from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.session import get_session
from app.deps.auth import require_roles
from app.models.user import User, UserRole
from app.schemas.user import UserRead

router = APIRouter(prefix="/api/v1/users", tags=["users"])


@router.get("", response_model=list[UserRead])
async def list_users(
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("admin")),
) -> list[User]:
    result = await session.execute(
        select(User).options(selectinload(User.role), selectinload(User.data))
    )
    return result.scalars().all()


@router.get("/drivers", response_model=list[UserRead])
async def list_drivers(
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("manager", "admin", "dispatcher")),
) -> list[User]:
    """Get list of active drivers for assignment."""
    result = await session.execute(
        select(User)
        .join(UserRole, User.role)
        .where(UserRole.name == "driver", User.is_active.is_(True))
        .options(selectinload(User.role), selectinload(User.data))
    )
    return list(result.scalars().all())


@router.patch("/{user_id}/status", response_model=UserRead)
async def update_user_status(
    user_id: int,
    is_active: bool,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("admin", "manager")),
) -> User:
    user = await session.get(User, user_id, options=[selectinload(User.role), selectinload(User.data)])
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if user.role and user.role.name == "admin" and (not current_user.role or current_user.role.name != "admin"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot modify admin user")
    if user.id == current_user.id and not is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot deactivate your own account"
        )
    user.is_active = is_active
    session.add(user)
    await session.commit()
    await session.refresh(user, attribute_names=["role", "data"])
    return user


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(
    user_id: int,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("admin", "manager")),
) -> Response:
    user = await session.get(User, user_id, options=[selectinload(User.role)])
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if user.role and user.role.name == "admin" and (not current_user.role or current_user.role.name != "admin"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot delete admin user")
    if user.id == current_user.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot delete yourself")
    await session.delete(user)
    await session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
