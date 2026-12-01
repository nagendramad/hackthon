#!/usr/bin/env python
"""Create the first production administrator without shipping demo credentials."""
import getpass
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.database import SessionLocal
from app.core.security import get_password_hash
from app.models.user import Role, Store, User


def create_admin():
    name = input("Administrator name: ").strip()
    email = input("Administrator email: ").strip().lower()
    password = getpass.getpass("Administrator password (min 12 characters): ")
    confirmation = getpass.getpass("Confirm password: ")

    if not name or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        raise SystemExit("Enter a name and a valid email address.")
    if len(password) < 12 or password != confirmation:
        raise SystemExit("Passwords must match and contain at least 12 characters.")

    db = SessionLocal()
    try:
        if db.query(User).filter(User.email == email).first():
            raise SystemExit("That email is already registered.")

        stores = db.query(Store).order_by(Store.id).all()
        if stores:
            print("Available stores:")
            for store in stores:
                print(f"  {store.id}: {store.store_name}")
            store_id = int(input("Choose store ID: ").strip())
            store = db.query(Store).filter(Store.id == store_id).first()
            if not store:
                raise SystemExit("Store not found.")
        else:
            store_name = input("Store name: ").strip()
            if not store_name:
                raise SystemExit("Store name is required.")
            store = Store(store_name=store_name, location=input("Store location: ").strip(), status="active")
            db.add(store)
            db.flush()

        role = db.query(Role).filter(Role.role_name == "admin").first()
        if not role:
            role = Role(role_name="admin", description="System administrator with full access")
            db.add(role)
            db.flush()

        db.add(User(
            name=name,
            email=email,
            password_hash=get_password_hash(password),
            role_id=role.id,
            store_id=store.id,
            status="active",
        ))
        db.commit()
        print(f"Administrator {email} created for {store.store_name}.")
    finally:
        db.close()


if __name__ == "__main__":
    create_admin()
