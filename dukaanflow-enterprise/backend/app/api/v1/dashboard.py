from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, case
from typing import List, Optional
from datetime import datetime, timedelta

from app.core.database import get_db
from app.core.security import get_current_active_user, require_roles
from app.models.user import (
    User,
    OperationalReport,
    Task,
    TaskStatus,
    TaskPriority,
    ReportStatus,
    ReportType,
    Department,
    Store,
)
from app.schemas import (
    DashboardStats,
    DepartmentSummary,
    ReportTrend,
    PriorityDistribution,
    AnalyticsSummary,
    PaginatedResponse,
)

router = APIRouter()


@router.get("/stats", response_model=DashboardStats)
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    # Base query filtered by store
    store_filter = OperationalReport.store_id == current_user.store_id
    
    # Role-based filtering
    if current_user.role.role_name == "employee":
        store_filter = store_filter & (OperationalReport.employee_id == current_user.id)
    elif current_user.role.role_name == "supervisor" and current_user.department_id:
        store_filter = store_filter & (OperationalReport.department_id == current_user.department_id)
    
    # Report counts
    pending_reports = db.query(OperationalReport).filter(
        store_filter,
        OperationalReport.status.in_([ReportStatus.PENDING, ReportStatus.IN_REVIEW])
    ).count()
    
    in_progress_reports = db.query(OperationalReport).filter(
        store_filter,
        OperationalReport.status == ReportStatus.APPROVED
    ).count()
    
    completed_reports = db.query(OperationalReport).filter(
        store_filter,
        OperationalReport.status.in_([ReportStatus.RESOLVED])
    ).count()
    
    # Task counts
    task_query = db.query(Task).join(OperationalReport).filter(OperationalReport.store_id == current_user.store_id)
    
    if current_user.role.role_name == "employee":
        task_query = task_query.filter(Task.assigned_to == current_user.id)
    elif current_user.role.role_name == "supervisor" and current_user.department_id:
        task_query = task_query.filter(OperationalReport.department_id == current_user.department_id)
    
    pending_tasks = task_query.filter(Task.status == TaskStatus.PENDING).count()
    assigned_tasks = task_query.filter(Task.status == TaskStatus.ASSIGNED).count()
    in_progress_tasks = task_query.filter(Task.status == TaskStatus.IN_PROGRESS).count()
    completed_tasks = task_query.filter(Task.status == TaskStatus.COMPLETED).count()
    
    # Overdue tasks
    overdue_tasks = task_query.filter(
        Task.due_date < datetime.utcnow(),
        Task.status.in_([TaskStatus.PENDING, TaskStatus.ASSIGNED, TaskStatus.IN_PROGRESS])
    ).count()
    
    # High priority issues
    high_priority_issues = db.query(OperationalReport).filter(
        store_filter,
        OperationalReport.priority.in_([TaskPriority.HIGH, TaskPriority.URGENT, TaskPriority.CRITICAL]),
        OperationalReport.status.in_([ReportStatus.PENDING, ReportStatus.IN_REVIEW, ReportStatus.APPROVED])
    ).count()
    
    return DashboardStats(
        pending_reports=pending_reports,
        in_progress_reports=in_progress_reports,
        completed_reports=completed_reports,
        pending_tasks=pending_tasks,
        assigned_tasks=assigned_tasks,
        in_progress_tasks=in_progress_tasks,
        completed_tasks=completed_tasks,
        overdue_tasks=overdue_tasks,
        high_priority_issues=high_priority_issues,
    )


@router.get("/recent-reports", response_model=List[dict])
def get_recent_reports(
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    store_filter = OperationalReport.store_id == current_user.store_id
    
    if current_user.role.role_name == "employee":
        store_filter = store_filter & (OperationalReport.employee_id == current_user.id)
    elif current_user.role.role_name == "supervisor" and current_user.department_id:
        store_filter = store_filter & (OperationalReport.department_id == current_user.department_id)
    
    reports = db.query(OperationalReport).filter(store_filter).order_by(
        desc(OperationalReport.created_at)
    ).limit(limit).all()
    
    return [
        {
            "id": r.id,
            "report_type": r.report_type.value,
            "description": r.description,
            "status": r.status.value,
            "priority": r.priority.value,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "employee_name": r.employee.name if r.employee else None,
        }
        for r in reports
    ]


@router.get("/recent-tasks", response_model=List[dict])
def get_recent_tasks(
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    task_query = db.query(Task).join(OperationalReport).filter(OperationalReport.store_id == current_user.store_id)
    
    if current_user.role.role_name == "employee":
        task_query = task_query.filter(Task.assigned_to == current_user.id)
    elif current_user.role.role_name == "supervisor" and current_user.department_id:
        task_query = task_query.filter(OperationalReport.department_id == current_user.department_id)
    
    tasks = task_query.order_by(desc(Task.created_at)).limit(limit).all()
    
    return [
        {
            "id": t.id,
            "task_title": t.task_title,
            "status": t.status.value,
            "priority": t.priority.value,
            "due_date": t.due_date.isoformat() if t.due_date else None,
            "assignee_name": t.assignee.name if t.assignee else None,
            "created_at": t.created_at.isoformat() if t.created_at else None,
        }
        for t in tasks
    ]


@router.get("/department-summaries", response_model=List[DepartmentSummary])
def get_department_summaries(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("supervisor", "manager", "admin")),
):
    dept_query = db.query(Department).filter(Department.store_id == current_user.store_id)
    
    if current_user.role.role_name == "supervisor" and current_user.department_id:
        dept_query = dept_query.filter(Department.id == current_user.department_id)
    
    departments = dept_query.all()
    
    summaries = []
    for dept in departments:
        total = db.query(OperationalReport).filter(
            OperationalReport.store_id == current_user.store_id,
            OperationalReport.department_id == dept.id,
        ).count()
        
        pending = db.query(OperationalReport).filter(
            OperationalReport.store_id == current_user.store_id,
            OperationalReport.department_id == dept.id,
            OperationalReport.status.in_([ReportStatus.PENDING, ReportStatus.IN_REVIEW])
        ).count()
        
        completed = db.query(OperationalReport).filter(
            OperationalReport.store_id == current_user.store_id,
            OperationalReport.department_id == dept.id,
            OperationalReport.status == ReportStatus.RESOLVED
        ).count()
        
        summaries.append(DepartmentSummary(
            department_id=dept.id,
            department_name=dept.department_name,
            total_reports=total,
            pending_reports=pending,
            completed_reports=completed,
        ))
    
    return summaries