#!/usr/bin/env python
"""
Database initialization and seeding script for DukaanFlow Enterprise.
Run this after setting up the database to create tables and seed demo data.
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.database import engine, Base, SessionLocal
from app.models.user import (
    User, Role, Store, Department, Product,
    UserRole, ReportStatus, TaskStatus, TaskPriority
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