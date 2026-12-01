#!/usr/bin/env python
"""
Database initialization and seeding script for DukaanFlow Enterprise.
Run this after setting up the database to create tables and seed demo data.
"""
import sys
import os
import json
from datetime import datetime, timedelta
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.database import engine, Base, SessionLocal
from app.models.user import (
    User, Role, Store, Department, Product, OperationalReport,
    UserRole, ReportStatus, ReportType, TaskStatus, TaskPriority, Task, ShiftHandover
)
from app.core.security import get_password_hash


def init_db():
    """Create all tables"""
    print("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    print("Tables created successfully!")


def seed_data():
    """Seed demo data for hackathon demonstration"""
    db = SessionLocal()
    try:
        print("Seeding demo data...")
        
        # Create roles
        roles_data = [
            {"role_name": "admin", "description": "System administrator with full access"},
            {"role_name": "manager", "description": "Store manager with oversight across departments"},
            {"role_name": "supervisor", "description": "Department supervisor managing team and approvals"},
            {"role_name": "employee", "description": "Frontline store employee reporting issues"},
        ]
        
        roles = {}
        for role_data in roles_data:
            role = db.query(Role).filter(Role.role_name == role_data["role_name"]).first()
            if not role:
                role = Role(**role_data)
                db.add(role)
                db.flush()
            roles[role_data["role_name"]] = role
        
        # Create demo store
        store = db.query(Store).filter(Store.store_name == "DukaanFlow Demo Store").first()
        if not store:
            store = Store(
                store_name="DukaanFlow Demo Store",
                location="Hyderabad, Telangana",
                status="active",
            )
            db.add(store)
            db.flush()
        
        # Create departments
        dept_names = ["Receiving", "Quality Control", "Maintenance", "Inventory", "Store Operations", "Produce", "Dairy", "Bakery"]
        departments = {}
        for dept_name in dept_names:
            dept = db.query(Department).filter(
                Department.store_id == store.id,
                Department.department_name == dept_name
            ).first()
            if not dept:
                dept = Department(store_id=store.id, department_name=dept_name)
                db.add(dept)
                db.flush()
            departments[dept_name] = dept
        
        # Create demo users
        users_data = [
            {
                "name": "Admin User",
                "email": "admin@dukaanflow.com",
                "password": "admin123",
                "role": "admin",
                "store_id": store.id,
                "department_id": None,
            },
            {
                "name": "Store Manager",
                "email": "manager@dukaanflow.com",
                "password": "manager123",
                "role": "manager",
                "store_id": store.id,
                "department_id": None,
            },
            {
                "name": "Receiving Supervisor",
                "email": "receiving.sup@dukaanflow.com",
                "password": "supervisor123",
                "role": "supervisor",
                "store_id": store.id,
                "department_id": departments["Receiving"].id,
            },
            {
                "name": "Quality Supervisor",
                "email": "quality.sup@dukaanflow.com",
                "password": "supervisor123",
                "role": "supervisor",
                "store_id": store.id,
                "department_id": departments["Quality Control"].id,
            },
            {
                "name": "Maintenance Supervisor",
                "email": "maint.sup@dukaanflow.com",
                "password": "supervisor123",
                "role": "supervisor",
                "store_id": store.id,
                "department_id": departments["Maintenance"].id,
            },
            {
                "name": "Inventory Employee",
                "email": "inventory.emp@dukaanflow.com",
                "password": "employee123",
                "role": "employee",
                "store_id": store.id,
                "department_id": departments["Inventory"].id,
            },
            {
                "name": "Produce Employee",
                "email": "produce.emp@dukaanflow.com",
                "password": "employee123",
                "role": "employee",
                "store_id": store.id,
                "department_id": departments["Produce"].id,
            },
            {
                "name": "Dairy Employee",
                "email": "dairy.emp@dukaanflow.com",
                "password": "employee123",
                "role": "employee",
                "store_id": store.id,
                "department_id": departments["Dairy"].id,
            },
            {
                "name": "Bakery Employee",
                "email": "bakery.emp@dukaanflow.com",
                "password": "employee123",
                "role": "employee",
                "store_id": store.id,
                "department_id": departments["Bakery"].id,
            },
        ]
        
        for user_data in users_data:
            existing = db.query(User).filter(User.email == user_data["email"]).first()
            if not existing:
                user = User(
                    name=user_data["name"],
                    email=user_data["email"],
                    password_hash=get_password_hash(user_data["password"]),
                    role_id=roles[user_data["role"]].id,
                    store_id=user_data["store_id"],
                    department_id=user_data["department_id"],
                    status="active",
                )
                db.add(user)
        
        # Create demo products
        products_data = [
            {"product_name": "Cooking Oil 1L", "sku": "OIL-1L-001", "category": "Grocery", "unit": "bottles", "store_id": store.id},
            {"product_name": "Biscuit Packets", "sku": "BIS-001", "category": "Snacks", "unit": "packets", "store_id": store.id},
            {"product_name": "Fresh Milk 1L", "sku": "MILK-1L-001", "category": "Dairy", "unit": "bottles", "store_id": store.id},
            {"product_name": "Whole Wheat Bread", "sku": "BRD-001", "category": "Bakery", "unit": "loaves", "store_id": store.id},
            {"product_name": "Bananas", "sku": "BAN-001", "category": "Produce", "unit": "kg", "store_id": store.id},
            {"product_name": "Apples", "sku": "APP-001", "category": "Produce", "unit": "kg", "store_id": store.id},
            {"product_name": "Yogurt Cups", "sku": "YOG-001", "category": "Dairy", "unit": "cups", "store_id": store.id},
            {"product_name": "Chips Packets", "sku": "CHP-001", "category": "Snacks", "unit": "packets", "store_id": store.id},
        ]
        
        for prod_data in products_data:
            existing = db.query(Product).filter(Product.sku == prod_data["sku"], Product.store_id == store.id).first()
            if not existing:
                product = Product(**prod_data)
                db.add(product)

        # Create a small, varied operations story for the first dashboard view.
        # Each record is checked by a stable title/text so rerunning setup is safe.
        db.flush()
        demo_admin = db.query(User).filter(User.email == "admin@dukaanflow.com").first()
        manager = db.query(User).filter(User.email == "manager@dukaanflow.com").first()
        inventory_employee = db.query(User).filter(User.email == "inventory.emp@dukaanflow.com").first()
        receiving_supervisor = db.query(User).filter(User.email == "receiving.sup@dukaanflow.com").first()
        maintenance_supervisor = db.query(User).filter(User.email == "maint.sup@dukaanflow.com").first()

        report_examples = [
            {
                "key": "demo-receiving-oil-discrepancy",
                "department": "Receiving",
                "employee": receiving_supervisor,
                "type": ReportType.GOODS_DISCREPANCY,
                "status": ReportStatus.PENDING,
                "priority": TaskPriority.HIGH,
                "description": "Five cartons of cooking oil missing from today’s supplier delivery.",
                "location": "Receiving bay",
                "text": "Invoice lists 55 cartons of cooking oil; 50 cartons were received from Sunrise Foods.",
                "extracted": {"product": "Cooking Oil", "expected_quantity": 55, "received_quantity": 50, "supplier_name": "Sunrise Foods"},
            },
            {
                "key": "demo-damaged-biscuits",
                "department": "Quality Control",
                "employee": inventory_employee,
                "type": ReportType.DAMAGE_REPORT,
                "status": ReportStatus.IN_REVIEW,
                "priority": TaskPriority.NORMAL,
                "description": "Twelve biscuit packets arrived damaged and were moved aside for review.",
                "location": "Aisle 6",
                "text": "Found 12 damaged biscuit packets in aisle 6 during the afternoon check.",
                "extracted": {"product": "Biscuit packets", "quantity": 12, "location": "Aisle 6", "issue_type": "Damaged"},
            },
            {
                "key": "demo-dairy-freezer",
                "department": "Maintenance",
                "employee": maintenance_supervisor,
                "type": ReportType.MAINTENANCE_REPORT,
                "status": ReportStatus.APPROVED,
                "priority": TaskPriority.URGENT,
                "description": "Dairy freezer temperature is above the safe range; technician requested.",
                "location": "Dairy Section",
                "text": "The dairy freezer is running warm and needs an urgent inspection.",
                "extracted": {"equipment_name": "Dairy freezer", "issue_description": "Temperature above safe range", "location": "Dairy Section"},
            },
            {
                "key": "demo-shelf-restock",
                "department": "Inventory",
                "employee": inventory_employee,
                "type": ReportType.REPLENISHMENT_REQUEST,
                "status": ReportStatus.RESOLVED,
                "priority": TaskPriority.NORMAL,
                "description": "Cooking oil shelf restocked after a low-stock alert.",
                "location": "Aisle 3",
                "text": "Cooking oil shelf was nearly empty in aisle 3 and has now been replenished.",
                "extracted": {"product": "Cooking Oil", "location": "Aisle 3"},
            },
        ]
        demo_reports = {}
        for example in report_examples:
            report = db.query(OperationalReport).filter(OperationalReport.description == example["description"]).first()
            if not report:
                report = OperationalReport(
                    store_id=store.id,
                    employee_id=example["employee"].id,
                    department_id=departments[example["department"]].id,
                    report_type=example["type"],
                    original_text=example["text"],
                    extracted_data=json.dumps(example["extracted"]),
                    description=example["description"],
                    location=example["location"],
                    priority=example["priority"],
                    status=example["status"],
                )
                db.add(report)
                db.flush()
            demo_reports[example["key"]] = report

        task_examples = [
            ("Inspect dairy freezer temperature", "Check the unit, record the temperature, and contact maintenance if it remains above the safe range.", maintenance_supervisor, demo_reports["demo-dairy-freezer"], TaskPriority.URGENT, TaskStatus.IN_PROGRESS, -1),
            ("Reconcile cooking oil delivery", "Count cartons against invoice 1048 and confirm the discrepancy with the supplier.", receiving_supervisor, demo_reports["demo-receiving-oil-discrepancy"], TaskPriority.HIGH, TaskStatus.ASSIGNED, 1),
            ("Remove damaged biscuit packets", "Keep the 12 damaged packets in the marked returns area and log disposal.", inventory_employee, demo_reports["demo-damaged-biscuits"], TaskPriority.NORMAL, TaskStatus.PENDING, 2),
            ("Complete evening aisle 3 stock check", "Verify cooking oil shelf levels and record the closing count.", inventory_employee, demo_reports["demo-shelf-restock"], TaskPriority.LOW, TaskStatus.COMPLETED, -2),
        ]
        for title, description, assignee, report, priority, status, due_offset in task_examples:
            task = db.query(Task).filter(Task.task_title == title, Task.report_id == report.id).first()
            if not task:
                task = Task(
                    report_id=report.id,
                    task_title=title,
                    description=description,
                    assigned_to=assignee.id if assignee else None,
                    assigned_by=manager.id if manager else demo_admin.id,
                    due_date=datetime.utcnow() + timedelta(days=due_offset),
                    priority=priority,
                    status=status,
                    completed_at=datetime.utcnow() - timedelta(days=1) if status == TaskStatus.COMPLETED else None,
                )
                db.add(task)

        if not db.query(ShiftHandover).filter(ShiftHandover.handover_summary == "Evening handover: freezer inspection is underway; delivery count needs follow-up.").first():
            db.add(ShiftHandover(
                store_id=store.id,
                department_id=departments["Store Operations"].id,
                outgoing_employee_id=manager.id if manager else demo_admin.id,
                incoming_employee_id=inventory_employee.id if inventory_employee else None,
                shift_name="Evening",
                handover_summary="Evening handover: freezer inspection is underway; delivery count needs follow-up.",
                pending_items=json.dumps({
                    "pending": ["Reconcile the cooking oil delivery against invoice 1048"],
                    "resolved": ["Cooking oil shelf in aisle 3 restocked"],
                    "watch_next_shift": ["Check dairy freezer temperature after technician visit", "Confirm supplier response on the short shipment"],
                }),
            ))
        
        db.commit()
        print("Demo data seeded successfully!")
        print("\nDemo Login Credentials:")
        print("  Admin: admin@dukaanflow.com / admin123")
        print("  Manager: manager@dukaanflow.com / manager123")
        print("  Supervisors: receiving.sup@dukaanflow.com / supervisor123")
        print("  Employees: inventory.emp@dukaanflow.com / employee123")
        
    except Exception as e:
        db.rollback()
        print(f"Error seeding data: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    init_db()
    seed_data()
