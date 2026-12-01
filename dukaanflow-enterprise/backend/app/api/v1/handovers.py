from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional
from datetime import datetime
import json

from app.core.database import get_db
from app.core.security import get_current_active_user, require_roles
from app.models.user import User, ShiftHandover, OperationalReport, Task, TaskStatus
from app.schemas import ShiftHandoverCreate, ShiftHandoverResponse, PaginatedResponse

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


@router.post("", response_model=ShiftHandoverResponse)
def create_handover(
    handover_data: ShiftHandoverCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    # Verify store access
    if handover_data.store_id != current_user.store_id:
        raise HTTPException(status_code=403, detail="Not authorized for this store")
    
    # Set outgoing employee to current user
    handover_data.outgoing_employee_id = current_user.id
    
    handover = ShiftHandover(
        store_id=handover_data.store_id,
        department_id=handover_data.department_id or current_user.department_id,
        outgoing_employee_id=handover_data.outgoing_employee_id,
        incoming_employee_id=handover_data.incoming_employee_id,
        shift_name=handover_data.shift_name,
        handover_summary=handover_data.handover_summary,
        pending_items=json.dumps(handover_data.pending_items) if handover_data.pending_items else None,
    )
    db.add(handover)
    db.commit()
    db.refresh(handover)
    
    create_audit_log(db, current_user.id, "create_handover", "shift_handovers", handover.id, {
        "shift_name": handover_data.shift_name,
    })
    
    return handover


@router.get("", response_model=PaginatedResponse)
def list_handovers(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    shift_name: Optional[str] = None,
    department_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    query = db.query(ShiftHandover).filter(ShiftHandover.store_id == current_user.store_id)
    
    if current_user.role.role_name == "employee":
        query = query.filter(
            (ShiftHandover.outgoing_employee_id == current_user.id) |
            (ShiftHandover.incoming_employee_id == current_user.id)
        )
    elif current_user.role.role_name == "supervisor" and current_user.department_id:
        query = query.filter(ShiftHandover.department_id == current_user.department_id)
    
    if shift_name:
        query = query.filter(ShiftHandover.shift_name == shift_name)
    if department_id:
        query = query.filter(ShiftHandover.department_id == department_id)
    
    query = query.order_by(desc(ShiftHandover.created_at))
    
    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


@router.get("/my-handovers", response_model=List[ShiftHandoverResponse])
def get_my_handovers(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    handovers = db.query(ShiftHandover).filter(
        ShiftHandover.store_id == current_user.store_id,
        (ShiftHandover.outgoing_employee_id == current_user.id) |
        (ShiftHandover.incoming_employee_id == current_user.id)
    ).order_by(desc(ShiftHandover.created_at)).all()
    
    return handovers


@router.get("/latest", response_model=ShiftHandoverResponse)
def get_latest_handover(
    department_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    query = db.query(ShiftHandover).filter(ShiftHandover.store_id == current_user.store_id)
    
    if department_id:
        query = query.filter(ShiftHandover.department_id == department_id)
    elif current_user.department_id:
        query = query.filter(ShiftHandover.department_id == current_user.department_id)
    
    handover = query.order_by(desc(ShiftHandover.created_at)).first()
    if not handover:
        raise HTTPException(status_code=404, detail="No handover found")
    
    return handover


@router.get("/{handover_id}", response_model=ShiftHandoverResponse)
def get_handover(handover_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    handover = db.query(ShiftHandover).filter(
        ShiftHandover.id == handover_id,
        ShiftHandover.store_id == current_user.store_id,
    ).first()
    if not handover:
        raise HTTPException(status_code=404, detail="Handover not found")
    return handover


@router.post("/parse-handover")
def parse_handover_text(
    request: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """AI-powered shift handover text parsing"""
    text = request.get("text", "")
    if not text:
        raise HTTPException(status_code=400, detail="Text is required")
    
    # Simple extraction for handover
    # In production, use LLM for structured extraction
    pending_tasks = []
    unresolved_issues = []
    expected_deliveries = []
    resolved_items = []
    notes = []
    
    lines = text.split('.')
    for line in lines:
        line = line.strip().lower()
        if not line:
            continue
        if any(kw in line for kw in ["resolved", "fixed", "repaired", "completed", "finished", "restocked"]):
            resolved_items.append(line)
        elif any(kw in line for kw in ["pending", "task", "need to", "should"]):
            pending_tasks.append(line)
        elif any(kw in line for kw in ["issue", "problem", "unresolved", "broken", "not working"]):
            unresolved_issues.append(line)
        elif any(kw in line for kw in ["delivery", "expected", "arriving", "coming"]):
            expected_deliveries.append(line)
        else:
            notes.append(line)
    
    return {
        "success": True,
        "extracted": {
            "handover_summary": text[:500],
            "pending_items": {
                "pending_tasks": pending_tasks,
                "resolved_items": resolved_items,
                "watch_next_shift": unresolved_issues + expected_deliveries + notes,
            }
        },
        "error": None,
        "original_text": text,
    }
