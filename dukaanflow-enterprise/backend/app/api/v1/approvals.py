from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional
from datetime import datetime
import json

from app.core.database import get_db
from app.core.security import get_current_active_user, require_roles
from app.models.user import User, Approval, ApprovalDecision, OperationalReport, ReportStatus
from app.schemas import ApprovalCreate, ApprovalDecisionRequest, ApprovalResponse, PaginatedResponse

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


@router.post("", response_model=ApprovalResponse)
def create_approval_request(
    approval_data: ApprovalCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    report = db.query(OperationalReport).filter(
        OperationalReport.id == approval_data.report_id,
        OperationalReport.store_id == current_user.store_id,
    ).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    # Check if approval already exists
    existing = db.query(Approval).filter(Approval.report_id == approval_data.report_id).first()
    if existing:
        raise HTTPException(status_code=400, detail="Approval request already exists")
    
    approval = Approval(
        report_id=approval_data.report_id,
        requested_by=current_user.id,
        decision=ApprovalDecision.PENDING,
        comments=approval_data.comments,
    )
    db.add(approval)
    
    # Update report status
    report.status = ReportStatus.IN_REVIEW
    
    db.commit()
    db.refresh(approval)
    
    create_audit_log(db, current_user.id, "request_approval", "approvals", approval.id, {
        "report_id": approval_data.report_id,
    })
    
    return approval


@router.get("", response_model=PaginatedResponse)
def list_approvals(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    decision: Optional[ApprovalDecision] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    query = db.query(Approval).join(OperationalReport).filter(
        OperationalReport.store_id == current_user.store_id
    )
    
    # Role-based filtering
    if current_user.role.role_name in ["supervisor", "manager"]:
        # Show approvals they can decide on
        query = query.filter(
            (Approval.decision == ApprovalDecision.PENDING) |
            (Approval.approved_by == current_user.id)
        )
    elif current_user.role.role_name == "employee":
        # Show only their requested approvals
        query = query.filter(Approval.requested_by == current_user.id)
    
    if decision:
        query = query.filter(Approval.decision == decision)
    
    query = query.order_by(desc(Approval.created_at))
    
    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


@router.get("/pending", response_model=List[ApprovalResponse])
def get_pending_approvals(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("supervisor", "manager", "admin")),
):
    approvals = db.query(Approval).join(OperationalReport).filter(
        OperationalReport.store_id == current_user.store_id,
        Approval.decision == ApprovalDecision.PENDING,
    ).order_by(Approval.created_at).all()
    
    return approvals


@router.get("/{approval_id}", response_model=ApprovalResponse)
def get_approval(approval_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    approval = db.query(Approval).join(OperationalReport).filter(
        Approval.id == approval_id,
        OperationalReport.store_id == current_user.store_id,
    ).first()
    if not approval:
        raise HTTPException(status_code=404, detail="Approval not found")
    return approval


@router.post("/{approval_id}/decide", response_model=ApprovalResponse)
def decide_approval(
    approval_id: int,
    decision_data: ApprovalDecisionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("supervisor", "manager", "admin")),
):
    approval = db.query(Approval).join(OperationalReport).filter(
        Approval.id == approval_id,
        OperationalReport.store_id == current_user.store_id,
    ).first()
    if not approval:
        raise HTTPException(status_code=404, detail="Approval not found")
    
    if approval.decision != ApprovalDecision.PENDING:
        raise HTTPException(status_code=400, detail="Approval already decided")
    
    approval.decision = decision_data.decision
    approval.comments = decision_data.comments
    approval.approved_by = current_user.id
    approval.decided_at = datetime.utcnow()
    
    # Update report status
    report = approval.report
    if decision_data.decision == ApprovalDecision.APPROVED:
        report.status = ReportStatus.APPROVED
        # Create task for approved action
        from app.models.user import Task, TaskStatus, TaskPriority
        task = Task(
            report_id=report.id,
            task_title=f"Execute approved {report.report_type.value.replace('_', ' ').title()}",
            description=report.description,
            assigned_to=current_user.id,
            assigned_by=current_user.id,
            priority=report.priority,
            status=TaskStatus.ASSIGNED,
        )
        db.add(task)
    elif decision_data.decision == ApprovalDecision.REJECTED:
        report.status = ReportStatus.REJECTED
    
    db.commit()
    db.refresh(approval)
    
    create_audit_log(db, current_user.id, "decide_approval", "approvals", approval_id, {
        "decision": decision_data.decision.value,
        "comments": decision_data.comments,
    })
    
    return approval