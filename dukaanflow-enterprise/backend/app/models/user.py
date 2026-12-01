from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Enum as SQLEnum, Text, Boolean, DECIMAL, Index
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.core.database import Base


class UserRole(str, enum.Enum):
    EMPLOYEE = "employee"
    SUPERVISOR = "supervisor"
    MANAGER = "manager"
    ADMIN = "admin"


class ReportStatus(str, enum.Enum):
    PENDING = "pending"
    IN_REVIEW = "in_review"
    APPROVED = "approved"
    REJECTED = "rejected"
    ESCALATED = "escalated"
    RESOLVED = "resolved"


class ReportType(str, enum.Enum):
    GOODS_DISCREPANCY = "goods_discrepancy"
    DAMAGE_REPORT = "damage_report"
    EXPIRY_REPORT = "expiry_report"
    MAINTENANCE_REPORT = "maintenance_report"
    REPLENISHMENT_REQUEST = "replenishment_request"
    GENERAL_ISSUE = "general_issue"


class TaskStatus(str, enum.Enum):
    PENDING = "pending"
    ASSIGNED = "assigned"
    IN_PROGRESS = "in_progress"
    WAITING_APPROVAL = "waiting_approval"
    COMPLETED = "completed"
    REJECTED = "rejected"
    ESCALATED = "escalated"


class TaskPriority(str, enum.Enum):
    LOW = "low"
    NORMAL = "normal"
    HIGH = "high"
    URGENT = "urgent"
    CRITICAL = "critical"


class ApprovalDecision(str, enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        Index('ix_users_store_role', 'store_id', 'role_id'),
        Index('ix_users_dept_status', 'department_id', 'status'),
        Index('ix_users_email_store', 'email', 'store_id'),
        Index('ix_users_created', 'created_at'),
    )

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role_id = Column(Integer, ForeignKey("roles.id"), nullable=False, index=True)
    store_id = Column(Integer, ForeignKey("stores.id"), nullable=False, index=True)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=True, index=True)
    status = Column(String(20), default="active", index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    role = relationship("Role", back_populates="users")
    store = relationship("Store", back_populates="users")
    department = relationship("Department", back_populates="users")
    submitted_reports = relationship("OperationalReport", foreign_keys="OperationalReport.employee_id", back_populates="employee")
    assigned_tasks = relationship("Task", foreign_keys="Task.assigned_to", back_populates="assignee")
    created_tasks = relationship("Task", foreign_keys="Task.assigned_by", back_populates="creator")
    outgoing_handovers = relationship("ShiftHandover", foreign_keys="ShiftHandover.outgoing_employee_id", back_populates="outgoing_employee")
    incoming_handovers = relationship("ShiftHandover", foreign_keys="ShiftHandover.incoming_employee_id", back_populates="incoming_employee")
    requested_approvals = relationship("Approval", foreign_keys="Approval.requested_by", back_populates="requester")
    approved_approvals = relationship("Approval", foreign_keys="Approval.approved_by", back_populates="approver")
    audit_logs = relationship("AuditLog", back_populates="user")


class Role(Base):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, index=True)
    role_name = Column(String(50), unique=True, nullable=False, index=True)
    description = Column(Text)
    
    users = relationship("User", back_populates="role")


class Store(Base):
    __tablename__ = "stores"
    __table_args__ = (
        Index('ix_stores_status', 'status'),
    )

    id = Column(Integer, primary_key=True, index=True)
    store_name = Column(String(100), nullable=False, index=True)
    location = Column(String(200))
    status = Column(String(20), default="active", index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    users = relationship("User", back_populates="store")
    departments = relationship("Department", back_populates="store")
    products = relationship("Product", back_populates="store")
    reports = relationship("OperationalReport", back_populates="store")
    handovers = relationship("ShiftHandover", back_populates="store")


class Department(Base):
    __tablename__ = "departments"
    __table_args__ = (
        Index('ix_dept_store_name', 'store_id', 'department_name'),
    )

    id = Column(Integer, primary_key=True, index=True)
    department_name = Column(String(100), nullable=False, index=True)
    store_id = Column(Integer, ForeignKey("stores.id"), nullable=False, index=True)
    
    store = relationship("Store", back_populates="departments")
    users = relationship("User", back_populates="department")
    reports = relationship("OperationalReport", back_populates="department")
    maintenance_tickets = relationship("MaintenanceTicket", back_populates="department")
    handovers = relationship("ShiftHandover", back_populates="department")


class Product(Base):
    __tablename__ = "products"
    __table_args__ = (
        Index('ix_product_store_category', 'store_id', 'category'),
        Index('ix_product_store_status', 'store_id', 'status'),
        Index('ix_product_name_store', 'product_name', 'store_id'),
    )

    id = Column(Integer, primary_key=True, index=True)
    product_name = Column(String(200), nullable=False, index=True)
    sku = Column(String(50), unique=True, index=True)
    category = Column(String(100), index=True)
    unit = Column(String(50))
    status = Column(String(20), default="active", index=True)
    store_id = Column(Integer, ForeignKey("stores.id"), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    store = relationship("Store", back_populates="products")
    goods_receipts = relationship("GoodsReceipt", back_populates="product")
    damage_reports = relationship("DamageReport", back_populates="product")
    damage_reports = relationship("DamageReport", back_populates="product")


class OperationalReport(Base):
    __tablename__ = "operational_reports"
    __table_args__ = (
        # Composite indexes for common query patterns
        Index('ix_reports_store_status', 'store_id', 'status'),
        Index('ix_reports_store_type', 'store_id', 'report_type'),
        Index('ix_reports_store_created', 'store_id', 'created_at'),
        Index('ix_reports_employee_created', 'employee_id', 'created_at'),
        Index('ix_reports_dept_status', 'department_id', 'status'),
    )

    id = Column(Integer, primary_key=True, index=True)
    store_id = Column(Integer, ForeignKey("stores.id"), nullable=False, index=True)
    employee_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=True, index=True)
    report_type = Column(SQLEnum(ReportType), nullable=False, index=True)
    original_text = Column(Text, nullable=False)
    extracted_data = Column(Text, nullable=True)  # JSON string
    description = Column(Text)
    location = Column(String(200))
    priority = Column(SQLEnum(TaskPriority), default=TaskPriority.NORMAL, index=True)
    status = Column(SQLEnum(ReportStatus), default=ReportStatus.PENDING, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    store = relationship("Store", back_populates="reports")
    employee = relationship("User", foreign_keys=[employee_id], back_populates="submitted_reports")
    department = relationship("Department", back_populates="reports")
    goods_receipt = relationship("GoodsReceipt", back_populates="report", uselist=False)
    damage_report = relationship("DamageReport", back_populates="report", uselist=False)
    maintenance_ticket = relationship("MaintenanceTicket", back_populates="report", uselist=False)
    tasks = relationship("Task", back_populates="report")
    approvals = relationship("Approval", back_populates="report")


class GoodsReceipt(Base):
    __tablename__ = "goods_receipts"
    __table_args__ = (
        Index('ix_goods_receipt_supplier', 'supplier_name'),
        Index('ix_goods_receipt_product', 'product_id'),
        Index('ix_goods_receipt_status', 'status'),
    )

    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("operational_reports.id"), nullable=False, unique=True, index=True)
    supplier_name = Column(String(200), nullable=False, index=True)
    invoice_number = Column(String(100), index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=True, index=True)
    expected_quantity = Column(DECIMAL(10, 2), nullable=False)
    received_quantity = Column(DECIMAL(10, 2), nullable=False)
    discrepancy_quantity = Column(DECIMAL(10, 2), nullable=False)
    status = Column(SQLEnum(ReportStatus), default=ReportStatus.PENDING, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    report = relationship("OperationalReport", back_populates="goods_receipt")
    product = relationship("Product", back_populates="goods_receipts")


class DamageReport(Base):
    __tablename__ = "damage_reports"
    __table_args__ = (
        Index('ix_damage_product', 'product_id'),
        Index('ix_damage_status', 'status'),
        Index('ix_damage_issue_type', 'issue_type'),
    )

    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("operational_reports.id"), nullable=False, unique=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=True, index=True)
    quantity = Column(DECIMAL(10, 2), nullable=False)
    issue_type = Column(String(50), nullable=False, index=True)  # "Damaged", "Expired"
    location = Column(String(200))
    status = Column(SQLEnum(ReportStatus), default=ReportStatus.PENDING, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    report = relationship("OperationalReport", back_populates="damage_report")
    product = relationship("Product", back_populates="damage_reports")


class MaintenanceTicket(Base):
    __tablename__ = "maintenance_tickets"
    __table_args__ = (
        Index('ix_maint_dept_status', 'department_id', 'status'),
        Index('ix_maint_assignee_status', 'assigned_to', 'status'),
        Index('ix_maint_equipment', 'equipment_name'),
    )

    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("operational_reports.id"), nullable=False, unique=True, index=True)
    equipment_name = Column(String(200), nullable=False, index=True)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=True, index=True)
    issue_description = Column(Text)
    assigned_to = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    priority = Column(SQLEnum(TaskPriority), default=TaskPriority.NORMAL, index=True)
    status = Column(SQLEnum(ReportStatus), default=ReportStatus.PENDING, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    report = relationship("OperationalReport", back_populates="maintenance_ticket")
    department = relationship("Department", back_populates="maintenance_tickets")
    assignee = relationship("User", foreign_keys=[assigned_to])


class Task(Base):
    __tablename__ = "tasks"
    __table_args__ = (
        Index('ix_tasks_assignee_status', 'assigned_to', 'status'),
        Index('ix_tasks_report_status', 'report_id', 'status'),
        Index('ix_tasks_due_date', 'due_date'),
        Index('ix_tasks_created', 'created_at'),
    )

    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("operational_reports.id"), nullable=True, index=True)
    task_title = Column(String(200), nullable=False)
    description = Column(Text)
    assigned_to = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    assigned_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    due_date = Column(DateTime(timezone=True), nullable=True, index=True)
    status = Column(SQLEnum(TaskStatus), default=TaskStatus.PENDING, index=True)
    priority = Column(SQLEnum(TaskPriority), default=TaskPriority.NORMAL, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    report = relationship("OperationalReport", back_populates="tasks")
    assignee = relationship("User", foreign_keys=[assigned_to], back_populates="assigned_tasks")
    creator = relationship("User", foreign_keys=[assigned_by], back_populates="created_tasks")


class ShiftHandover(Base):
    __tablename__ = "shift_handovers"
    __table_args__ = (
        Index('ix_handovers_store_date', 'store_id', 'created_at'),
        Index('ix_handovers_dept_date', 'department_id', 'created_at'),
        Index('ix_handovers_outgoing', 'outgoing_employee_id'),
    )

    id = Column(Integer, primary_key=True, index=True)
    store_id = Column(Integer, ForeignKey("stores.id"), nullable=False, index=True)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=True, index=True)
    outgoing_employee_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    incoming_employee_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    shift_name = Column(String(50), nullable=False)
    handover_summary = Column(Text)
    pending_items = Column(Text)  # JSON string
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    store = relationship("Store", back_populates="handovers")
    department = relationship("Department", back_populates="handovers")
    outgoing_employee = relationship("User", foreign_keys=[outgoing_employee_id], back_populates="outgoing_handovers")
    incoming_employee = relationship("User", foreign_keys=[incoming_employee_id], back_populates="incoming_handovers")


class Approval(Base):
    __tablename__ = "approvals"
    __table_args__ = (
        Index('ix_approvals_report', 'report_id'),
        Index('ix_approvals_decision', 'decision'),
        Index('ix_approvals_requested', 'requested_by'),
        Index('ix_approvals_created', 'created_at'),
    )

    id = Column(Integer, primary_key=True, index=True)
    report_id = Column(Integer, ForeignKey("operational_reports.id"), nullable=False, index=True)
    requested_by = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    approved_by = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    decision = Column(SQLEnum(ApprovalDecision), default=ApprovalDecision.PENDING, index=True)
    comments = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    decided_at = Column(DateTime(timezone=True), nullable=True)

    report = relationship("OperationalReport", back_populates="approvals")
    requester = relationship("User", foreign_keys=[requested_by], back_populates="requested_approvals")
    approver = relationship("User", foreign_keys=[approved_by], back_populates="approved_approvals")


class AuditLog(Base):
    __tablename__ = "audit_logs"
    __table_args__ = (
        Index('ix_audit_user_date', 'user_id', 'created_at'),
        Index('ix_audit_entity', 'entity_type', 'entity_id'),
        Index('ix_audit_action', 'action'),
        Index('ix_audit_created', 'created_at'),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    action = Column(String(100), nullable=False, index=True)
    entity_type = Column(String(50), nullable=False, index=True)
    entity_id = Column(Integer, nullable=False, index=True)
    details = Column(Text)  # JSON string
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    user = relationship("User", back_populates="audit_logs")


class Notification(Base):
    __tablename__ = "notifications"
    __table_args__ = (
        Index('ix_notifications_user_read_created', 'user_id', 'read_at', 'created_at'),
        Index('ix_notifications_entity', 'entity_type', 'entity_id'),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String(160), nullable=False)
    message = Column(Text, nullable=False)
    entity_type = Column(String(40), nullable=False, index=True)
    entity_id = Column(Integer, nullable=False, index=True)
    read_at = Column(DateTime(timezone=True), nullable=True, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    user = relationship("User")
