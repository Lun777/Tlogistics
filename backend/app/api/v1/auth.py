from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.security import create_access_token, get_password_hash, verify_password
from app.db.session import get_session
from app.deps.auth import get_current_user
from app.models.user import User, UserData, UserRole
from app.schemas.auth import Token
from app.schemas.user import EmployeeCreate, UserCreate, UserRead

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


async def _get_role_by_name(session: AsyncSession, name: str) -> UserRole:
    result = await session.execute(select(UserRole).where(UserRole.name == name))
    role = result.scalar_one_or_none()
    if role is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=f"Role '{name}' not found"
        )
    return role


async def _get_user_by_email(session: AsyncSession, email: str) -> User | None:
    result = await session.execute(
        select(User).where(User.email == email).options(selectinload(User.role))
    )
    return result.scalar_one_or_none()


async def _create_user_with_role(
    session: AsyncSession,
    payload: UserCreate,
    role: UserRole,
    is_active: bool = True,
) -> User:
    user = User(
        email=payload.email,
        password_hash=get_password_hash(payload.password),
        role_id=role.id,
        is_active=is_active,
    )
    session.add(user)
    await session.flush()

    user_data = UserData(
        user_id=user.id,
        full_name=payload.full_name,
        phone=payload.phone,
        gender=payload.gender,
        date_of_birth=payload.date_of_birth,
        avatar_url=payload.avatar_url,
    )
    session.add(user_data)
    await session.commit()
    await session.refresh(user, attribute_names=["role", "data"])
    return user


@router.post("/register", response_model=UserRead, status_code=status.HTTP_201_CREATED)
async def register_customer(
    payload: UserCreate, session: AsyncSession = Depends(get_session)
) -> User:
    existing = await _get_user_by_email(session, payload.email)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Email already registered"
        )

    role = await _get_role_by_name(session, "customer")
    return await _create_user_with_role(session, payload, role)


@router.post(
    "/register/employee",
    response_model=UserRead,
    status_code=status.HTTP_201_CREATED,
)
async def register_employee(
    payload: EmployeeCreate,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
) -> User:
    if current_user.role is None or current_user.role.name not in {"manager", "admin"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only manager or admin can create employees",
        )

    existing = await _get_user_by_email(session, payload.email)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Email already registered"
        )

    role = await _get_role_by_name(session, payload.role)
    return await _create_user_with_role(session, payload, role)


@router.post("/login", response_model=Token)
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    session: AsyncSession = Depends(get_session),
) -> Token:
    user = await _get_user_by_email(session, form_data.username)
    if user is None or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect credentials"
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="User is inactive"
        )
    token = create_access_token(subject=user.id)
    return Token(access_token=token)


@router.get("/me", response_model=UserRead)
async def get_me(current_user: User = Depends(get_current_user)) -> User:
    return current_user
