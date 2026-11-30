from fastapi import APIRouter, Depends, Query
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
    AuditLogResponse,
)

router = APIRouter()


@router.get("/summary", response_model=AnalyticsSummary)
def get_analytics_summary(
    days: int = Query(30, ge=1, le=365),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("supervisor", "manager", "admin")),
):
    start_date = datetime.utcnow() - timedelta(days=days)
    store_filter = OperationalReport.store_id == current_user.store_id
    
    # Dashboard stats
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
        OperationalReport.status == ReportStatus.RESOLVED
    ).count()
    
    task_query = db.query(Task).join(OperationalReport).filter(OperationalReport.store_id == current_user.store_id)
    
    pending_tasks = task_query.filter(Task.status == TaskStatus.PENDING).count()
    assigned_tasks = task_query.filter(Task.status == TaskStatus.ASSIGNED).count()
    in_progress_tasks = task_query.filter(Task.status == TaskStatus.IN_PROGRESS).count()
    completed_tasks = task_query.filter(Task.status == TaskStatus.COMPLETED).count()
    
    overdue_tasks = task_query.filter(
        Task.due_date < datetime.utcnow(),
        Task.status.in_([TaskStatus.PENDING, TaskStatus.ASSIGNED, TaskStatus.IN_PROGRESS])
    ).count()
    
    high_priority_issues = db.query(OperationalReport).filter(
        store_filter,
        OperationalReport.priority.in_([TaskPriority.HIGH, TaskPriority.URGENT, TaskPriority.CRITICAL]),
        OperationalReport.status.in_([ReportStatus.PENDING, ReportStatus.IN_REVIEW, ReportStatus.APPROVED])
    ).count()
    
    dashboard_stats = DashboardStats(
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
    
    # Department summaries
    departments = db.query(Department).filter(Department.store_id == current_user.store_id).all()
    department_summaries = []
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
        
        department_summaries.append(DepartmentSummary(
            department_id=dept.id,
            department_name=dept.department_name,
            total_reports=total,
            pending_reports=pending,
            completed_reports=completed,
        ))
    
    # Report trends (daily for last 30 days)
    report_trends = []
    for i in range(days):
        date = (datetime.utcnow() - timedelta(days=i)).date()
        count = db.query(OperationalReport).filter(
            store_filter,
            func.date(OperationalReport.created_at) == date,
        ).count()
        report_trends.append(ReportTrend(
            date=date.isoformat(),
            count=count,
        ))
    report_trends.reverse()
    
    # Priority distribution
    priority_distribution = []
    for priority in TaskPriority:
        count = db.query(OperationalReport).filter(
            store_filter,
            OperationalReport.priority == priority,
        ).count()
        priority_distribution.append(PriorityDistribution(
            priority=priority,
            count=count,
        ))
    
    return AnalyticsSummary(
        dashboard_stats=dashboard_stats,
        department_summaries=department_summaries,
        report_trends=report_trends,
        priority_distribution=priority_distribution,
    )


@router.get("/report-types", response_model=List[dict])
def get_report_type_distribution(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("supervisor", "manager", "admin")),
):
    results = db.query(
        OperationalReport.report_type,
        func.count(OperationalReport.id)
    ).filter(
        OperationalReport.store_id == current_user.store_id,
    ).group_by(OperationalReport.report_type).all()
    
    return [
        {"report_type": rt.value, "count": count}
        for rt, count in results
    ]


@router.get("/task-completion-rate", response_model=dict)
def get_task_completion_rate(
    days: int = Query(30, ge=1, le=365),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("supervisor", "manager", "admin")),
):
    start_date = datetime.utcnow() - timedelta(days=days)
    
    total = db.query(Task).join(OperationalReport).filter(
        OperationalReport.store_id == current_user.store_id,
        Task.created_at >= start_date,
    ).count()
    
    completed = db.query(Task).join(OperationalReport).filter(
        OperationalReport.store_id == current_user.store_id,
        Task.created_at >= start_date,
        Task.status == TaskStatus.COMPLETED,
    ).count()
    
    rate = (completed / total * 100) if total > 0 else 0
    
    return {
        "total_tasks": total,
        "completed_tasks": completed,
        "completion_rate": round(rate, 2),
    }


@router.get("/avg-resolution-time", response_model=dict)
def get_avg_resolution_time(
    days: int = Query(30, ge=1, le=365),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("supervisor", "manager", "admin")),
):
    start_date = datetime.utcnow() - timedelta(days=days)
    
    # Average time from report creation to resolution
    resolved_reports = db.query(OperationalReport).filter(
        OperationalReport.store_id == current_user.store_id,
        OperationalReport.status == ReportStatus.RESOLVED,
        OperationalReport.created_at >= start_date,
        OperationalReport.updated_at.isnot(None),
    ).all()
    
    if not resolved_reports:
        return {"avg_hours": 0, "count": 0}
    
    total_hours = sum(
        (r.updated_at - r.created_at).total_seconds() / 3600
        for r in resolved_reports
    )
    
    return {
        "avg_hours": round(total_hours / len(resolved_reports), 2),
        "count": len(resolved_reports),
    }