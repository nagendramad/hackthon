from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from typing import List, Optional
from datetime import datetime, timedelta
from decimal import Decimal
import json

from app.core.database import get_db
from app.core.security import get_current_active_user, require_roles
from app.models.user import (
    User,
    OperationalReport,
    GoodsReceipt,
    DamageReport,
    MaintenanceTicket,
    Task,
    TaskStatus,
    TaskPriority,
    ReportStatus,
    ReportType,
    Product,
)
from app.schemas import (
    ReportCreate,
    ReportUpdate,
    OperationalReportResponse,
    GoodsReceiptCreate,
    GoodsReceiptResponse,
    DamageReportCreate,
    DamageReportResponse,
    MaintenanceTicketCreate,
    MaintenanceTicketResponse,
    TaskCreate,
    TaskUpdate,
    TaskResponse,
    PaginatedResponse,
)
from app.services.ai_service import parse_report_text
from app.services.notification_service import notify_urgent_report

router = APIRouter()


def create_audit_log(db: Session, user_id: int, action: str, entity_type: str, entity_id: int, details: dict = None):
    from app.models.user import AuditLog
    audit = AuditLog(
        user_id=user_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        details=json.dumps(details) if details else None,
    )
    db.add(audit)


@router.post("/parse", response_model=dict)
def parse_report(request: dict, current_user: User = Depends(get_current_active_user)):
    """AI-powered report parsing endpoint"""
    text = request.get("text", "")
    if not text:
        raise HTTPException(status_code=400, detail="Text is required")
    
    result = parse_report_text(text, current_user.store_id, current_user.department_id)
    return result


@router.post("", response_model=OperationalReportResponse)
def create_report(
    report_data: ReportCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    report = OperationalReport(
        store_id=current_user.store_id,
        employee_id=current_user.id,
        department_id=current_user.department_id,
        report_type=report_data.report_type,
        original_text=report_data.original_text,
        extracted_data=report_data.extracted_data,
        description=report_data.description,
        location=report_data.location,
        priority=report_data.priority,
        status=ReportStatus.PENDING,
    )
    db.add(report)
    db.flush()
    
    # Create type-specific record
    if report_data.report_type == ReportType.GOODS_DISCREPANCY:
        if not report_data.extracted_data:
            raise HTTPException(status_code=400, detail="Extracted data required for goods discrepancy")
        extracted = json.loads(report_data.extracted_data)
        expected = Decimal(str(extracted.get("expected_quantity", 0)))
        received = Decimal(str(extracted.get("received_quantity", 0)))
        discrepancy = expected - received
        
        goods = GoodsReceipt(
            report_id=report.id,
            supplier_name=extracted.get("supplier_name", ""),
            invoice_number=extracted.get("invoice_number"),
            product_id=extracted.get("product_id"),
            expected_quantity=expected,
            received_quantity=received,
            discrepancy_quantity=discrepancy,
        )
        db.add(goods)
    
    elif report_data.report_type in [ReportType.DAMAGE_REPORT, ReportType.EXPIRY_REPORT]:
        if not report_data.extracted_data:
            raise HTTPException(status_code=400, detail="Extracted data required for damage/expiry report")
        extracted = json.loads(report_data.extracted_data)
        damage = DamageReport(
            report_id=report.id,
            product_id=extracted.get("product_id"),
            quantity=Decimal(str(extracted.get("quantity", 0))),
            issue_type=extracted.get("issue_type", "Damaged"),
            location=extracted.get("location"),
        )
        db.add(damage)
    
    elif report_data.report_type == ReportType.MAINTENANCE_REPORT:
        if not report_data.extracted_data:
            raise HTTPException(status_code=400, detail="Extracted data required for maintenance report")
        extracted = json.loads(report_data.extracted_data)
        ticket = MaintenanceTicket(
            report_id=report.id,
            equipment_name=extracted.get("equipment_name", ""),
            department_id=current_user.department_id,
            issue_description=extracted.get("issue_description", ""),
            priority=report_data.priority,
        )
        db.add(ticket)

    if report_data.priority in [TaskPriority.URGENT, TaskPriority.CRITICAL]:
        notify_urgent_report(db, report)
    
    db.commit()
    db.refresh(report)
    
    create_audit_log(db, current_user.id, "create_report", "operational_reports", report.id, {
        "report_type": report_data.report_type.value,
    })
    
    return report


@router.get("", response_model=PaginatedResponse)
def list_reports(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    report_type: Optional[ReportType] = None,
    status: Optional[ReportStatus] = None,
    department_id: Optional[int] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    query = db.query(OperationalReport).filter(OperationalReport.store_id == current_user.store_id)
    
    if current_user.role.role_name == "employee":
        query = query.filter(OperationalReport.employee_id == current_user.id)
    elif current_user.role.role_name == "supervisor" and current_user.department_id:
        query = query.filter(OperationalReport.department_id == current_user.department_id)
    
    if report_type:
        query = query.filter(OperationalReport.report_type == report_type)
    if status:
        query = query.filter(OperationalReport.status == status)
    if department_id:
        query = query.filter(OperationalReport.department_id == department_id)
    if start_date:
        query = query.filter(OperationalReport.created_at >= start_date)
    if end_date:
        query = query.filter(OperationalReport.created_at <= end_date)
    
    query = query.order_by(desc(OperationalReport.created_at))
    
    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


@router.get("/{report_id}", response_model=OperationalReportResponse)
def get_report(report_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    report = db.query(OperationalReport).filter(
        OperationalReport.id == report_id,
        OperationalReport.store_id == current_user.store_id,
    ).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    # Check permissions
    if current_user.role.role_name == "employee" and report.employee_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    return report


@router.patch("/{report_id}", response_model=OperationalReportResponse)
def update_report(
    report_id: int,
    report_data: ReportUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    report = db.query(OperationalReport).filter(
        OperationalReport.id == report_id,
        OperationalReport.store_id == current_user.store_id,
    ).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    # Check permissions
    if current_user.role.role_name == "employee" and report.employee_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    update_data = report_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(report, field, value)
    
    db.commit()
    db.refresh(report)
    
    create_audit_log(db, current_user.id, "update_report", "operational_reports", report.id, update_data)
    
    return report


@router.post("/{report_id}/approve")
def approve_report(
    report_id: int,
    decision_data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("supervisor", "manager", "admin")),
):
    from app.models.user import Approval, ApprovalDecision
    from app.schemas import ApprovalDecisionRequest
    
    report = db.query(OperationalReport).filter(
        OperationalReport.id == report_id,
        OperationalReport.store_id == current_user.store_id,
    ).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    decision = ApprovalDecision(decision_data.get("decision"))
    comments = decision_data.get("comments")
    
    approval = db.query(Approval).filter(Approval.report_id == report_id).first()
    if not approval:
        approval = Approval(
            report_id=report_id,
            requested_by=report.employee_id,
            approved_by=current_user.id,
            decision=decision,
            comments=comments,
            decided_at=datetime.utcnow(),
        )
        db.add(approval)
    else:
        approval.decision = decision
        approval.comments = comments
        approval.approved_by = current_user.id
        approval.decided_at = datetime.utcnow()
    
    # Update report status based on approval
    if decision == ApprovalDecision.APPROVED:
        report.status = ReportStatus.APPROVED
        # Create tasks from approved report
        task = Task(
            report_id=report.id,
            task_title=f"Resolve {report.report_type.value.replace('_', ' ').title()}",
            description=report.description,
            assigned_to=current_user.id,
            assigned_by=current_user.id,
            priority=report.priority,
            status=TaskStatus.ASSIGNED,
        )
        db.add(task)
    elif decision == ApprovalDecision.REJECTED:
        report.status = ReportStatus.REJECTED
    
    db.commit()
    db.refresh(report)
    
    create_audit_log(db, current_user.id, "approve_report", "operational_reports", report_id, {
        "decision": decision.value,
        "comments": comments,
    })
    
    return {"message": f"Report {decision.value}", "report": report}


# Goods Receipt endpoints
@router.post("/goods-receipts", response_model=GoodsReceiptResponse)
def create_goods_receipt(
    data: GoodsReceiptCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    discrepancy = data.expected_quantity - data.received_quantity
    receipt = GoodsReceipt(
        report_id=0,  # Will be set after report creation
        supplier_name=data.supplier_name,
        invoice_number=data.invoice_number,
        product_id=data.product_id,
        expected_quantity=data.expected_quantity,
        received_quantity=data.received_quantity,
        discrepancy_quantity=discrepancy,
    )
    db.add(receipt)
    db.commit()
    db.refresh(receipt)
    return receipt


@router.get("/goods-receipts", response_model=List[GoodsReceiptResponse])
def list_goods_receipts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    return db.query(GoodsReceipt).join(OperationalReport).filter(
        OperationalReport.store_id == current_user.store_id
    ).all()


# Damage Report endpoints
@router.post("/damage-reports", response_model=DamageReportResponse)
def create_damage_report(
    data: DamageReportCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    damage = DamageReport(**data.model_dump(), report_id=0)
    db.add(damage)
    db.commit()
    db.refresh(damage)
    return damage


@router.get("/damage-reports", response_model=List[DamageReportResponse])
def list_damage_reports(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    return db.query(DamageReport).join(OperationalReport).filter(
        OperationalReport.store_id == current_user.store_id
    ).all()


# Maintenance Ticket endpoints
@router.post("/maintenance-tickets", response_model=MaintenanceTicketResponse)
def create_maintenance_ticket(
    data: MaintenanceTicketCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    ticket = MaintenanceTicket(**data.model_dump(), report_id=0)
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    return ticket


@router.get("/maintenance-tickets", response_model=List[MaintenanceTicketResponse])
def list_maintenance_tickets(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    return db.query(MaintenanceTicket).join(OperationalReport).filter(
        OperationalReport.store_id == current_user.store_id
    ).all()


@router.patch("/maintenance-tickets/{ticket_id}", response_model=MaintenanceTicketResponse)
def update_maintenance_ticket(
    ticket_id: int,
    data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    ticket = db.query(MaintenanceTicket).filter(MaintenanceTicket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Maintenance ticket not found")
    
    for field, value in data.items():
        if hasattr(ticket, field):
            setattr(ticket, field, value)
    
    db.commit()
    db.refresh(ticket)
    return ticket
