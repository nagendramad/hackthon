from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import timedelta

from app.core.database import get_db
from app.core.security import (
    verify_password,
    get_password_hash,
    create_access_token,
    get_current_active_user,
    require_roles,
)
from app.models.user import User, Role
from app.schemas import (
    LoginRequest,
    Token,
    UserCreate,
    UserUpdate,
    UserResponse,
    RoleCreate,
    RoleResponse,
    StoreCreate,
    StoreResponse,
    DepartmentCreate,
    DepartmentResponse,
)

router = APIRouter()


@router.post("/login", response_model=Token)
def login(login_data: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == login_data.email).first()
    if not user or not verify_password(login_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = create_access_token(
        data={"sub": str(user.id)},
        expires_delta=timedelta(minutes=30),
    )
    return {"access_token": access_token, "token_type": "bearer"}


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_active_user)):
    return current_user


# Admin user management
@router.post("/users", response_model=UserResponse, dependencies=[Depends(require_roles("admin"))])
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


@router.get("/users", response_model=list[UserResponse], dependencies=[Depends(require_roles("admin", "manager"))])
def list_users(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    query = db.query(User)
    if current_user.role.role_name == "manager":
        query = query.filter(User.store_id == current_user.store_id)
    return query.offset(skip).limit(limit).all()


@router.get("/users/{user_id}", response_model=UserResponse, dependencies=[Depends(require_roles("admin", "manager"))])
def get_user(user_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if current_user.role.role_name == "manager" and user.store_id != current_user.store_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    return user


@router.patch("/users/{user_id}", response_model=UserResponse, dependencies=[Depends(require_roles("admin"))])
def update_user(user_id: int, user_data: UserUpdate, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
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


@router.get("/roles", response_model=list[RoleResponse])
def list_roles(db: Session = Depends(get_db)):
    return db.query(Role).all()


# Store management
@router.post("/stores", response_model=StoreResponse, dependencies=[Depends(require_roles("admin"))])
def create_store(store_data: StoreCreate, db: Session = Depends(get_db)):
    store = User.__table__.metadata.tables["stores"].insert().values(**store_data.model_dump())
    # Using ORM
    from app.models.user import Store
    store = Store(**store_data.model_dump())
    db.add(store)
    db.commit()
    db.refresh(store)
    return store


@router.get("/stores", response_model=list[StoreResponse])
def list_stores(db: Session = Depends(get_db)):
    return db.query(Store).all()


@router.get("/stores/{store_id}", response_model=StoreResponse)
def get_store(store_id: int, db: Session = Depends(get_db)):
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


@router.get("/departments", response_model=list[DepartmentResponse])
def list_departments(store_id: int = None, db: Session = Depends(get_db)):
    query = db.query(Department)
    if store_id:
        query = query.filter(Department.store_id == store_id)
    return query.all()