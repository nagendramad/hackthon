from datetime import datetime

from sqlalchemy import and_, or_
from sqlalchemy.orm import Session

from app.models.user import (
    Notification,
    OperationalReport,
    ReportStatus,
    Role,
    Task,
    TaskStatus,
    User,
)


def _add_notification(db: Session, user_id: int, title: str, message: str, entity_type: str, entity_id: int):
    exists = db.query(Notification.id).filter(
        Notification.user_id == user_id,
        Notification.entity_type == entity_type,
        Notification.entity_id == entity_id,
    ).first()
    if not exists:
        db.add(Notification(
            user_id=user_id,
            title=title,
            message=message,
            entity_type=entity_type,
            entity_id=entity_id,
        ))


def notify_urgent_report(db: Session, report: OperationalReport):
    recipients = db.query(User).join(User.role).filter(
        User.store_id == report.store_id,
        User.status == "active",
        or_(
            Role.role_name.in_(["admin", "manager"]),
            and_(
                Role.role_name == "supervisor",
                or_(report.department_id is None, User.department_id == report.department_id),
            ),
        ),
    ).all()
    message = report.description or report.original_text[:180]
    for recipient in recipients:
        _add_notification(db, recipient.id, "Urgent report received", message, "urgent_report", report.id)


def notify_task_assignment(db: Session, task: Task, assignee_id: int):
    _add_notification(
        db,
        assignee_id,
        "Task assigned to you",
        task.task_title,
        "task_assigned",
        task.id,
    )


def create_overdue_task_notifications(db: Session, store_id: int):
    now = datetime.utcnow()
    overdue_tasks = db.query(Task).join(Task.report).filter(
        OperationalReport.store_id == store_id,
        Task.due_date < now,
        Task.status.in_([TaskStatus.PENDING, TaskStatus.ASSIGNED, TaskStatus.IN_PROGRESS]),
    ).all()

    for task in overdue_tasks:
        report = task.report
        recipients = set()
        if task.assigned_to:
            recipients.add(task.assigned_to)
        supervisors = db.query(User.id).join(User.role).filter(
            User.store_id == store_id,
            User.status == "active",
            or_(report.department_id is None, User.department_id == report.department_id),
            Role.role_name.in_(["supervisor", "manager", "admin"]),
        ).all()
        recipients.update(user_id for (user_id,) in supervisors)
        for user_id in recipients:
            _add_notification(
                db,
                user_id,
                "Task is overdue",
                task.task_title,
                "task_overdue",
                task.id,
            )
