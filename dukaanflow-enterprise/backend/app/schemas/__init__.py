from typing import Optional, List, Any, Dict, Union, Literal
from datetime import datetime
from pydantic import BaseModel, EmailStr, Field, field_validator
from decimal import Decimal
import enum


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


# Auth schemas
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    sub: Optional[str] = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


# User schemas
class RoleBase(BaseModel):
    role_name: UserRole
    description: Optional[str] = None


class RoleCreate(RoleBase):
    pass


class RoleResponse(RoleBase):
    id: int

    class Config:
        from_attributes = True


class StoreBase(BaseModel):
    store_name: str
    location: Optional[str] = None


class StoreCreate(StoreBase):
    pass


class StoreResponse(StoreBase):
    id: int
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


class DepartmentBase(BaseModel):
    department_name: str
    store_id: int


class DepartmentCreate(DepartmentBase):
    pass


class DepartmentResponse(DepartmentBase):
    id: int

    class Config:
        from_attributes = True


class UserBase(BaseModel):
    name: str
    email: EmailStr
    role_id: int
    store_id: int
    department_id: Optional[int] = None


class UserCreate(UserBase):
    password: str = Field(..., min_length=6)


class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    role_id: Optional[int] = None
    store_id: Optional[int] = None
    department_id: Optional[int] = None
    status: Optional[str] = None


class UserResponse(UserBase):
    id: int
    status: str
    created_at: datetime
    role: Optional[RoleResponse] = None
    store: Optional[StoreResponse] = None
    department: Optional[DepartmentResponse] = None

    class Config:
        from_attributes = True


# Product schemas
class ProductBase(BaseModel):
    product_name: str
    sku: Optional[str] = None
    category: Optional[str] = None
    unit: Optional[str] = None
    store_id: int


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    product_name: Optional[str] = None
    sku: Optional[str] = None
    category: Optional[str] = None
    unit: Optional[str] = None
    status: Optional[str] = None


class ProductResponse(ProductBase):
    id: int
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


# AI Processing schemas
class AIExtractedData(BaseModel):
    intent: ReportType
    product: Optional[str] = None
    quantity: Optional[Decimal] = None
    unit: Optional[str] = None
    location: Optional[str] = None
    department: Optional[str] = None
    issue_type: Optional[str] = None
    priority: TaskPriority = TaskPriority.NORMAL
    missing_fields: List[str] = []
    requires_confirmation: bool = True
    expected_quantity: Optional[Decimal] = None
    received_quantity: Optional[Decimal] = None
    supplier_name: Optional[str] = None
    invoice_number: Optional[str] = None
    equipment_name: Optional[str] = None
    handover_summary: Optional[str] = None
    pending_items: Optional[List[str]] = None


class ParseReportRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000)


class ParseReportResponse(BaseModel):
    success: bool
    extracted: Optional[AIExtractedData] = None
    error: Optional[str] = None
    original_text: str


# Report schemas
class ReportBase(BaseModel):
    report_type: ReportType
    original_text: str
    description: Optional[str] = None
    location: Optional[str] = None
    priority: TaskPriority = TaskPriority.NORMAL


class ReportCreate(ReportBase):
    extracted_data: Optional[str] = None  # JSON string


class ReportUpdate(BaseModel):
    description: Optional[str] = None
    location: Optional[str] = None
    priority: Optional[TaskPriority] = None
    status: Optional[ReportStatus] = None


class GoodsReceiptBase(BaseModel):
    supplier_name: str
    invoice_number: Optional[str] = None
    product_id: Optional[int] = None
    expected_quantity: Decimal
    received_quantity: Decimal


class GoodsReceiptCreate(GoodsReceiptBase):
    pass


class GoodsReceiptResponse(GoodsReceiptBase):
    id: int
    report_id: int
    discrepancy_quantity: Decimal
    status: ReportStatus
    created_at: datetime

    class Config:
        from_attributes = True


class DamageReportBase(BaseModel):
    product_id: Optional[int] = None
    quantity: Decimal
    issue_type: str
    location: Optional[str] = None


class DamageReportCreate(DamageReportBase):
    pass


class DamageReportResponse(DamageReportBase):
    id: int
    report_id: int
    status: ReportStatus
    created_at: datetime

    class Config:
        from_attributes = True


class MaintenanceTicketBase(BaseModel):
    equipment_name: str
    department_id: Optional[int] = None
    issue_description: str
    assigned_to: Optional[int] = None
    priority: TaskPriority = TaskPriority.NORMAL


class MaintenanceTicketCreate(MaintenanceTicketBase):
    pass


class MaintenanceTicketResponse(MaintenanceTicketBase):
    id: int
    report_id: int
    status: ReportStatus
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class OperationalReportResponse(ReportBase):
    id: int
    store_id: int
    employee_id: int
    department_id: Optional[int] = None
    status: ReportStatus
    extracted_data: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    goods_receipt: Optional[GoodsReceiptResponse] = None
    damage_report: Optional[DamageReportResponse] = None
    maintenance_ticket: Optional[MaintenanceTicketResponse] = None

    class Config:
        from_attributes = True


# Task schemas
class TaskBase(BaseModel):
    task_title: str
    description: Optional[str] = None
    assigned_to: Optional[int] = None
    due_date: Optional[datetime] = None
    priority: TaskPriority = TaskPriority.NORMAL


class TaskCreate(TaskBase):
    report_id: Optional[int] = None


class TaskUpdate(BaseModel):
    task_title: Optional[str] = None
    description: Optional[str] = None
    assigned_to: Optional[int] = None
    due_date: Optional[datetime] = None
    status: Optional[TaskStatus] = None
    priority: Optional[TaskPriority] = None


class TaskAssignmentRequest(BaseModel):
    assigned_to: Optional[int] = None


class TaskAssigneeSummary(BaseModel):
    id: int
    name: str
    department: Optional[DepartmentResponse] = None

    class Config:
        from_attributes = True


class TaskReportSummary(BaseModel):
    id: int
    report_type: ReportType
    description: Optional[str] = None
    department_id: Optional[int] = None

    class Config:
        from_attributes = True


class TaskResponse(TaskBase):
    id: int
    report_id: Optional[int] = None
    assigned_by: Optional[int] = None
    status: TaskStatus
    created_at: datetime
    completed_at: Optional[datetime] = None
    assignee: Optional[TaskAssigneeSummary] = None
    report: Optional[TaskReportSummary] = None

    class Config:
        from_attributes = True


# Handover schemas
class ShiftHandoverBase(BaseModel):
    store_id: int
    department_id: Optional[int] = None
    shift_name: str
    handover_summary: Optional[str] = None
    pending_items: Optional[Any] = None


class ShiftHandoverCreate(ShiftHandoverBase):
    outgoing_employee_id: int
    incoming_employee_id: Optional[int] = None


class HandoverPersonSummary(BaseModel):
    id: int
    name: str

    class Config:
        from_attributes = True


class HandoverDepartmentSummary(BaseModel):
    id: int
    department_name: str

    class Config:
        from_attributes = True


class HandoverFollowUp(BaseModel):
    id: str
    text: str
    status: Literal['pending', 'resolved', 'watch'] = 'pending'
    assigned_to: Optional[int] = None


class ShiftHandoverResponse(ShiftHandoverBase):
    id: int
    outgoing_employee_id: int
    incoming_employee_id: Optional[int] = None
    created_at: datetime
    department: Optional[HandoverDepartmentSummary] = None
    outgoing_employee: Optional[HandoverPersonSummary] = None
    incoming_employee: Optional[HandoverPersonSummary] = None
    pending_items: Optional[List[HandoverFollowUp]] = None

    @field_validator("pending_items", mode="before")
    @classmethod
    def decode_pending_items(cls, value):
        if isinstance(value, str):
            import json
            try:
                decoded = json.loads(value)
            except json.JSONDecodeError:
                decoded = [value] if value else []
        else:
            decoded = value
        if decoded is None:
            return []
        if isinstance(decoded, list):
            return [
                {"id": str(index + 1), "text": item, "status": "pending", "assigned_to": None}
                if isinstance(item, str) else item
                for index, item in enumerate(decoded)
            ]
        if isinstance(decoded, dict):
            groups = [
                ("pending", decoded.get("pending", decoded.get("pending_tasks", []))),
                ("resolved", decoded.get("resolved", decoded.get("resolved_items", []))),
                ("watch", decoded.get("watch_next_shift", decoded.get("unresolved_issues", []) + decoded.get("expected_deliveries", []) + decoded.get("notes", []))),
            ]
            return [
                {"id": f"legacy-{status}-{index + 1}", "text": text, "status": status, "assigned_to": None}
                for status, items in groups
                for index, text in enumerate(items)
            ]
        return []

    class Config:
        from_attributes = True


# Approval schemas
class ApprovalBase(BaseModel):
    comments: Optional[str] = None


class ApprovalCreate(ApprovalBase):
    report_id: int


class ApprovalDecisionRequest(BaseModel):
    decision: ApprovalDecision
    comments: Optional[str] = None


class ApprovalResponse(ApprovalBase):
    id: int
    report_id: int
    requested_by: int
    approved_by: Optional[int] = None
    decision: ApprovalDecision
    created_at: datetime
    decided_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# Analytics schemas
class DashboardStats(BaseModel):
    pending_reports: int
    in_progress_reports: int
    completed_reports: int
    pending_tasks: int
    assigned_tasks: int
    in_progress_tasks: int
    completed_tasks: int
    overdue_tasks: int
    high_priority_issues: int


class DepartmentSummary(BaseModel):
    department_id: int
    department_name: str
    total_reports: int
    pending_reports: int
    completed_reports: int


class ReportTrend(BaseModel):
    date: str
    count: int


class PriorityDistribution(BaseModel):
    priority: TaskPriority
    count: int


class DepartmentResolutionTime(BaseModel):
    department_id: int
    department_name: str
    avg_hours: float
    resolved_reports: int


class RecurringIssueTrend(BaseModel):
    report_type: ReportType
    current_count: int
    previous_count: int
    change_percent: float


class AnalyticsSummary(BaseModel):
    dashboard_stats: DashboardStats
    department_summaries: List[DepartmentSummary]
    report_trends: List[ReportTrend]
    priority_distribution: List[PriorityDistribution]
    report_type_distribution: List[Dict[str, Any]] = Field(default_factory=list)
    avg_resolution_time: Dict[str, Any] = Field(default_factory=dict)
    task_completion_rate: Dict[str, Any] = Field(default_factory=dict)
    department_resolution_times: List[DepartmentResolutionTime] = Field(default_factory=list)
    recurring_issue_trends: List[RecurringIssueTrend] = Field(default_factory=list)


class NotificationResponse(BaseModel):
    id: int
    title: str
    message: str
    entity_type: str
    entity_id: int
    read_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class HandoverItemUpdate(BaseModel):
    status: Optional[Literal['pending', 'resolved', 'watch']] = None
    assigned_to: Optional[int] = None


# Audit schemas
class AuditLogResponse(BaseModel):
    id: int
    user_id: int
    action: str
    entity_type: str
    entity_id: int
    details: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# Pagination
class PaginatedResponse(BaseModel):
    items: List[Any]
    total: int
    page: int
    page_size: int
    total_pages: int
