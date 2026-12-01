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
    now = datetime.utcnow()
    start_date = now - timedelta(days=days)
    previous_start = start_date - timedelta(days=days)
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

    report_type_counts = db.query(
        OperationalReport.report_type,
        func.count(OperationalReport.id),
    ).filter(
        store_filter,
    ).group_by(OperationalReport.report_type).all()
    report_type_distribution = [
        {"report_type": report_type.value, "count": count}
        for report_type, count in report_type_counts
    ]

    all_resolved = db.query(OperationalReport).filter(
        store_filter,
        OperationalReport.status == ReportStatus.RESOLVED,
        OperationalReport.created_at >= start_date,
        OperationalReport.updated_at.isnot(None),
    ).all()
    avg_resolution_time = {
        "avg_hours": round(sum((report.updated_at - report.created_at).total_seconds() / 3600 for report in all_resolved) / len(all_resolved), 2) if all_resolved else 0,
        "count": len(all_resolved),
    }

    period_tasks = db.query(Task).join(OperationalReport).filter(
        OperationalReport.store_id == current_user.store_id,
        Task.created_at >= start_date,
    )
    period_task_count = period_tasks.count()
    period_completed_tasks = period_tasks.filter(Task.status == TaskStatus.COMPLETED).count()
    task_completion_rate = {
        "total_tasks": period_task_count,
        "completed_tasks": period_completed_tasks,
        "completion_rate": round(period_completed_tasks / period_task_count * 100, 2) if period_task_count else 0,
    }

    department_resolution_times = []
    for dept in departments:
        resolved = db.query(OperationalReport.created_at, OperationalReport.updated_at).filter(
            OperationalReport.store_id == current_user.store_id,
            OperationalReport.department_id == dept.id,
            OperationalReport.status == ReportStatus.RESOLVED,
            OperationalReport.created_at >= start_date,
            OperationalReport.updated_at.isnot(None),
        ).all()
        avg_hours = sum((updated_at - created_at).total_seconds() / 3600 for created_at, updated_at in resolved) / len(resolved) if resolved else 0
        department_resolution_times.append({
            "department_id": dept.id,
            "department_name": dept.department_name,
            "avg_hours": round(avg_hours, 2),
            "resolved_reports": len(resolved),
        })

    current_counts = dict(db.query(
        OperationalReport.report_type,
        func.count(OperationalReport.id),
    ).filter(
        store_filter,
        OperationalReport.created_at >= start_date,
        OperationalReport.created_at < now,
    ).group_by(OperationalReport.report_type).all())
    previous_counts = dict(db.query(
        OperationalReport.report_type,
        func.count(OperationalReport.id),
    ).filter(
        store_filter,
        OperationalReport.created_at >= previous_start,
        OperationalReport.created_at < start_date,
    ).group_by(OperationalReport.report_type).all())
    recurring_issue_trends = []
    for report_type in ReportType:
        current_count = current_counts.get(report_type, 0)
        previous_count = previous_counts.get(report_type, 0)
        change_percent = round((current_count - previous_count) / previous_count * 100, 1) if previous_count else (100.0 if current_count else 0.0)
        recurring_issue_trends.append({
            "report_type": report_type,
            "current_count": current_count,
            "previous_count": previous_count,
            "change_percent": change_percent,
        })
    recurring_issue_trends.sort(key=lambda row: row["current_count"], reverse=True)
    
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
        report_type_distribution=report_type_distribution,
        avg_resolution_time=avg_resolution_time,
        task_completion_rate=task_completion_rate,
        department_resolution_times=department_resolution_times,
        recurring_issue_trends=recurring_issue_trends,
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
