from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime

from app.core.database import get_db
from app.core.security import get_current_active_user, require_roles, get_password_hash
from app.models.user import User, Role, Store, Department, Product, AuditLog
from app.schemas import (
    UserCreate, UserUpdate, UserResponse,
    RoleCreate, RoleResponse,
    StoreCreate, StoreResponse,
    DepartmentCreate, DepartmentResponse,
    ProductCreate, ProductUpdate, ProductResponse,
    AuditLogResponse,
    PaginatedResponse,
)

router = APIRouter()


# User management
@router.post("", response_model=UserResponse, dependencies=[Depends(require_roles("admin"))])
def create_user(user_data: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == user_data.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_password = get_password_hash(user_data.password)
    user = User(
        name=user_data.name,
        email=user_data.email,
        password_hash=hashed_password,
        role_id=user_data.role_id,
        store_id=user_data.store_id,
        department_id=user_data.department_id,
        status="active",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.get("", response_model=PaginatedResponse)
def list_users(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    role: Optional[str] = None,
    department_id: Optional[int] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    query = db.query(User).filter(User.store_id == current_user.store_id)
    
    if current_user.role.role_name == "manager":
        pass  # Can see all in store
    elif current_user.role.role_name == "supervisor" and current_user.department_id:
        query = query.filter(User.department_id == current_user.department_id)
    elif current_user.role.role_name == "employee":
        query = query.filter(User.id == current_user.id)
    
    if role:
        query = query.join(User.role).filter(User.role.has(role_name=role))
    if department_id:
        query = query.filter(User.department_id == department_id)
    if status:
        query = query.filter(User.status == status)
    
    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


@router.get("/{user_id}", response_model=UserResponse)
def get_user(user_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    user = db.query(User).filter(User.id == user_id, User.store_id == current_user.store_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.patch("/{user_id}", response_model=UserResponse, dependencies=[Depends(require_roles("admin", "manager"))])
def update_user(user_id: int, user_data: UserUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    user = db.query(User).filter(User.id == user_id, User.store_id == current_user.store_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Manager can only update users in their store
    if current_user.role.role_name == "manager" and user.store_id != current_user.store_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    update_data = user_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(user, field, value)
    
    db.commit()
    db.refresh(user)
    return user


# Role management
@router.post("/roles", response_model=RoleResponse, dependencies=[Depends(require_roles("admin"))])
def create_role(role_data: RoleCreate, db: Session = Depends(get_db)):
    existing = db.query(Role).filter(Role.role_name == role_data.role_name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Role already exists")
    
    role = Role(**role_data.model_dump())
    db.add(role)
    db.commit()
    db.refresh(role)
    return role


@router.get("/roles", response_model=List[RoleResponse])
def list_roles(db: Session = Depends(get_db)):
    return db.query(Role).all()


# Store management
@router.post("/stores", response_model=StoreResponse, dependencies=[Depends(require_roles("admin"))])
def create_store(store_data: StoreCreate, db: Session = Depends(get_db)):
    from app.models.user import Store
    store = Store(**store_data.model_dump())
    db.add(store)
    db.commit()
    db.refresh(store)
    return store


@router.get("/stores", response_model=List[StoreResponse])
def list_stores(db: Session = Depends(get_db)):
    return db.query(Store).all()


@router.get("/stores/{store_id}", response_model=StoreResponse)
def get_store(store_id: int, db: Session = Depends(get_db)):
    from app.models.user import Store
    store = db.query(Store).filter(Store.id == store_id).first()
    if not store:
        raise HTTPException(status_code=404, detail="Store not found")
    return store


# Department management
@router.post("/departments", response_model=DepartmentResponse, dependencies=[Depends(require_roles("admin"))])
def create_department(dept_data: DepartmentCreate, db: Session = Depends(get_db)):
    from app.models.user import Department
    dept = Department(**dept_data.model_dump())
    db.add(dept)
    db.commit()
    db.refresh(dept)
    return dept


@router.get("/departments", response_model=List[DepartmentResponse])
def list_departments(store_id: int = None, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    from app.models.user import Department
    query = db.query(Department)
    if store_id:
        query = query.filter(Department.store_id == store_id)
    elif current_user.store_id:
        query = query.filter(Department.store_id == current_user.store_id)
    return query.all()


# Product management
@router.post("/products", response_model=ProductResponse, dependencies=[Depends(require_roles("admin", "manager"))])
def create_product(product_data: ProductCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if current_user.role.role_name == "manager" and product_data.store_id != current_user.store_id:
        raise HTTPException(status_code=403, detail="Not authorized for this store")
    
    product = Product(**product_data.model_dump())
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


@router.get("/products", response_model=PaginatedResponse)
def list_products(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    category: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    query = db.query(Product).filter(Product.store_id == current_user.store_id)
    
    if category:
        query = query.filter(Product.category == category)
    if search:
        query = query.filter(Product.product_name.ilike(f"%{search}%"))
    
    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )


@router.get("/products/{product_id}", response_model=ProductResponse)
def get_product(product_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    product = db.query(Product).filter(Product.id == product_id, Product.store_id == current_user.store_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.patch("/products/{product_id}", response_model=ProductResponse, dependencies=[Depends(require_roles("admin", "manager"))])
def update_product(product_id: int, product_data: ProductUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    product = db.query(Product).filter(Product.id == product_id, Product.store_id == current_user.store_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    update_data = product_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(product, field, value)
    
    db.commit()
    db.refresh(product)
    return product


# Audit logs
@router.get("/audit-logs", response_model=PaginatedResponse)
def list_audit_logs(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    user_id: Optional[int] = None,
    action: Optional[str] = None,
    entity_type: Optional[str] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "manager")),
):
    query = db.query(AuditLog).join(User).filter(User.store_id == current_user.store_id)
    
    if user_id:
        query = query.filter(AuditLog.user_id == user_id)
    if action:
        query = query.filter(AuditLog.action == action)
    if entity_type:
        query = query.filter(AuditLog.entity_type == entity_type)
    if start_date:
        query = query.filter(AuditLog.created_at >= start_date)
    if end_date:
        query = query.filter(AuditLog.created_at <= end_date)
    
    query = query.order_by(AuditLog.created_at.desc())
    
    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=(total + page_size - 1) // page_size,
    )