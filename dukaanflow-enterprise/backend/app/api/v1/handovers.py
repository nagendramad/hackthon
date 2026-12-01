from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional
from datetime import datetime
import json
from uuid import uuid4

from app.core.database import get_db
from app.core.security import get_current_active_user, require_roles
from app.models.user import User, ShiftHandover, OperationalReport, Task, TaskStatus
from app.schemas import ShiftHandoverCreate, ShiftHandoverResponse, HandoverItemUpdate, PaginatedResponse

router = APIRouter()


def normalize_follow_up_items(items):
    if isinstance(items, list):
        normalized = []
        for item in items:
            if isinstance(item, str):
                item = {"text": item, "status": "pending"}
            if not isinstance(item, dict) or not str(item.get("text", "")).strip():
                continue
            normalized.append({
                "id": str(item.get("id") or uuid4()),
                "text": str(item["text"]).strip(),
                "status": item.get("status") if item.get("status") in {"pending", "resolved", "watch"} else "pending",
                "assigned_to": item.get("assigned_to"),
            })
        return normalized

    if not isinstance(items, dict):
        return []
    groups = [
        ("pending", items.get("pending", items.get("pending_tasks", []))),
        ("resolved", items.get("resolved", items.get("resolved_items", []))),
        ("watch", items.get("watch_next_shift", items.get("unresolved_issues", []) + items.get("expected_deliveries", []) + items.get("notes", []))),
    ]
    return normalize_follow_up_items([
        {"text": text, "status": status}
        for status, values in groups
        for text in (values or [])
    ])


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

    if handover_data.department_id:
        from app.models.user import Department
        department = db.query(Department).filter(
            Department.id == handover_data.department_id,
            Department.store_id == current_user.store_id,
        ).first()
        if not department:
            raise HTTPException(status_code=404, detail="Department not found in this store")

    if handover_data.incoming_employee_id:
        incoming = db.query(User).filter(
            User.id == handover_data.incoming_employee_id,
            User.store_id == current_user.store_id,
            User.status == "active",
        ).first()
        if not incoming:
            raise HTTPException(status_code=404, detail="Incoming teammate not found in this store")
    
    # Set outgoing employee to current user
    handover_data.outgoing_employee_id = current_user.id
    
    handover = ShiftHandover(
        store_id=handover_data.store_id,
        department_id=handover_data.department_id or current_user.department_id,
        outgoing_employee_id=handover_data.outgoing_employee_id,
        incoming_employee_id=handover_data.incoming_employee_id,
        shift_name=handover_data.shift_name,
        handover_summary=handover_data.handover_summary,
        pending_items=json.dumps(normalize_follow_up_items(handover_data.pending_items)),
    )
    db.add(handover)
    db.flush()
    create_audit_log(db, current_user.id, "create_handover", "shift_handovers", handover.id, {
        "shift_name": handover_data.shift_name,
    })
    db.commit()
    db.refresh(handover)
    
    return handover


@router.patch("/{handover_id}/items/{item_id}", response_model=ShiftHandoverResponse)
def update_handover_item(
    handover_id: int,
    item_id: str,
    update: HandoverItemUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    handover = db.query(ShiftHandover).filter(
        ShiftHandover.id == handover_id,
        ShiftHandover.store_id == current_user.store_id,
    ).first()
    if not handover:
        raise HTTPException(status_code=404, detail="Handover not found")
    if current_user.role.role_name == "employee" and current_user.id not in {handover.outgoing_employee_id, handover.incoming_employee_id}:
        raise HTTPException(status_code=403, detail="Not authorized for this handover")
    if current_user.role.role_name == "supervisor" and handover.department_id != current_user.department_id:
        raise HTTPException(status_code=403, detail="Not authorized for this department")

    try:
        saved_items = json.loads(handover.pending_items or "[]")
    except json.JSONDecodeError:
        saved_items = []
    items = normalize_follow_up_items(saved_items)
    item = next((entry for entry in items if entry["id"] == item_id), None)
    if not item:
        raise HTTPException(status_code=404, detail="Follow-up item not found")

    changes = update.model_dump(exclude_unset=True)
    if "status" in changes:
        item["status"] = changes["status"]
    if "assigned_to" in changes:
        assignee_id = changes["assigned_to"]
        if assignee_id is not None:
            assignee = db.query(User).filter(
                User.id == assignee_id,
                User.store_id == current_user.store_id,
                User.status == "active",
            ).first()
            if not assignee:
                raise HTTPException(status_code=404, detail="Teammate not found in this store")
            if handover.department_id and assignee.department_id != handover.department_id:
                raise HTTPException(status_code=400, detail="Choose a teammate from the handover department")
        item["assigned_to"] = assignee_id

    handover.pending_items = json.dumps(items)
    create_audit_log(db, current_user.id, "update_handover_follow_up", "shift_handovers", handover.id, {
        "item_id": item_id,
        **changes,
    })
    db.commit()
    db.refresh(handover)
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
