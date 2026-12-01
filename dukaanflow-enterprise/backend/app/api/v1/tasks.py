from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, func, or_
from typing import List, Optional
from datetime import datetime, timedelta

from app.core.database import get_db
from app.core.security import get_current_active_user, require_roles
from app.models.user import User, Task, TaskStatus, TaskPriority, OperationalReport
from app.schemas import TaskCreate, TaskUpdate, TaskAssignmentRequest, TaskResponse, PaginatedResponse
from app.services.notification_service import notify_task_assignment

router = APIRouter()


@router.post("", response_model=TaskResponse)
def create_task(
    task_data: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    task = Task(
        report_id=task_data.report_id,
        task_title=task_data.task_title,
        description=task_data.description,
        assigned_to=task_data.assigned_to,
        assigned_by=current_user.id,
        due_date=task_data.due_date,
        priority=task_data.priority,
        status=TaskStatus.ASSIGNED if task_data.assigned_to else TaskStatus.PENDING,
    )
    db.add(task)
    db.flush()
    if task.assigned_to:
        notify_task_assignment(db, task, task.assigned_to)
    db.commit()
    db.refresh(task)
    return task


@router.get("", response_model=PaginatedResponse)
def list_tasks(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    status: Optional[TaskStatus] = None,
    assigned_to: Optional[int] = None,
    priority: Optional[TaskPriority] = None,
    department_id: Optional[int] = None,
    search: Optional[str] = None,
    overdue: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    query = db.query(Task).join(Task.report).filter(Task.report.has(store_id=current_user.store_id))
    
    if current_user.role.role_name == "employee":
        query = query.filter(Task.assigned_to == current_user.id)
    elif current_user.role.role_name == "supervisor" and current_user.department_id:
        # Supervisors see tasks in their department
        query = query.filter(Task.report.has(department_id=current_user.department_id))
    
    if status:
        query = query.filter(Task.status == status)
    if assigned_to:
        query = query.filter(Task.assigned_to == assigned_to)
    if priority:
        query = query.filter(Task.priority == priority)
    if department_id:
        query = query.filter(Task.report.has(department_id=department_id))
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(or_(Task.task_title.ilike(term), Task.description.ilike(term)))
    if overdue:
        query = query.filter(
            Task.due_date < datetime.utcnow(),
            Task.status.in_([TaskStatus.PENDING, TaskStatus.ASSIGNED, TaskStatus.IN_PROGRESS]),
        )
    
    query = query.order_by(desc(Task.created_at))
    
    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


@router.get("/my-tasks", response_model=List[TaskResponse])
def get_my_tasks(
    status: Optional[TaskStatus] = None,
    priority: Optional[TaskPriority] = None,
    department_id: Optional[int] = None,
    search: Optional[str] = None,
    overdue: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    query = db.query(Task).filter(Task.assigned_to == current_user.id)
    if status:
        query = query.filter(Task.status == status)
    if priority:
        query = query.filter(Task.priority == priority)
    if department_id:
        query = query.filter(Task.report.has(department_id=department_id))
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(or_(Task.task_title.ilike(term), Task.description.ilike(term)))
    if overdue:
        query = query.filter(
            Task.due_date < datetime.utcnow(),
            Task.status.in_([TaskStatus.PENDING, TaskStatus.ASSIGNED, TaskStatus.IN_PROGRESS]),
        )
    return query.order_by(desc(Task.created_at)).all()


@router.get("/{task_id}", response_model=TaskResponse)
def get_task(task_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    task = db.query(Task).join(Task.report).filter(
        Task.id == task_id,
        OperationalReport.store_id == current_user.store_id,
    ).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    # Check permissions
    if current_user.role.role_name == "employee" and task.assigned_to != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    if current_user.role.role_name == "supervisor" and task.report.department_id != current_user.department_id:
        raise HTTPException(status_code=403, detail="Not authorized for this department")
    
    return task


@router.patch("/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: int,
    task_data: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    task = db.query(Task).join(Task.report).filter(
        Task.id == task_id,
        OperationalReport.store_id == current_user.store_id,
    ).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    if current_user.role.role_name == "supervisor" and task.report.department_id != current_user.department_id:
        raise HTTPException(status_code=403, detail="Not authorized for this department")
    
    # Check permissions
    if current_user.role.role_name == "employee" and task.assigned_to != current_user.id:
        # Employees can only update status of their own tasks
        allowed_fields = {"status"}
        update_data = task_data.model_dump(exclude_unset=True)
        for field in list(update_data.keys()):
            if field not in allowed_fields:
                del update_data[field]
    else:
        update_data = task_data.model_dump(exclude_unset=True)
        update_data.pop("assigned_to", None)
    
    for field, value in update_data.items():
        setattr(task, field, value)
    
    # Auto-set completed_at when status changes to completed
    if task_data.status == TaskStatus.COMPLETED and task.completed_at is None:
        task.completed_at = datetime.utcnow()
    
    db.commit()
    db.refresh(task)
    return task


@router.post("/{task_id}/assign", response_model=TaskResponse)
def assign_task(
    task_id: int,
    assignment: TaskAssignmentRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("supervisor", "manager", "admin")),
):
    task = db.query(Task).join(Task.report).filter(
        Task.id == task_id,
        OperationalReport.store_id == current_user.store_id,
    ).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    if current_user.role.role_name == "supervisor" and task.report.department_id != current_user.department_id:
        raise HTTPException(status_code=403, detail="Not authorized for this department")

    assignee = None
    if assignment.assigned_to is not None:
        assignee = db.query(User).filter(
            User.id == assignment.assigned_to,
            User.store_id == current_user.store_id,
            User.status == "active",
        ).first()
    if assignment.assigned_to is not None and not assignee:
        raise HTTPException(status_code=404, detail="Assignee not found in this store")
    if assignee and current_user.role.role_name == "supervisor" and assignee.department_id != task.report.department_id:
        raise HTTPException(status_code=400, detail="Choose a teammate from the task department")

    task.assigned_to = assignee.id if assignee else None
    task.assigned_by = current_user.id
    task.status = TaskStatus.ASSIGNED if assignee else TaskStatus.PENDING
    if assignee:
        notify_task_assignment(db, task, assignee.id)
    db.commit()
    db.refresh(task)
    return task
