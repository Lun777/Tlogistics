from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.session import get_session
from app.deps.auth import require_roles
from app.models.request import Order
from app.models.task import DriverTask, DriverTaskStatus
from app.models.user import User
from app.schemas.task import DriverTaskCreate, DriverTaskRead

router = APIRouter(prefix="/api/v1", tags=["driver_tasks"])


async def _get_status_id(session: AsyncSession, name: str) -> int:
    status_id = await session.scalar(
        select(DriverTaskStatus.id).where(DriverTaskStatus.name == name)
    )
    if status_id is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Driver task status '{name}' not configured",
        )
    return status_id


async def _get_task(session: AsyncSession, task_id: int) -> DriverTask | None:
    result = await session.execute(
        select(DriverTask)
        .where(DriverTask.id == task_id)
        .options(selectinload(DriverTask.status))
    )
    return result.scalar_one_or_none()


@router.post("/orders/{order_id}/tasks", response_model=DriverTaskRead, status_code=status.HTTP_201_CREATED)
async def create_task(
    order_id: int,
    payload: DriverTaskCreate,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("dispatcher", "manager", "admin")),
) -> DriverTask:
    order = await session.get(Order, order_id)
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")

    driver_id = payload.driver_id or order.driver_id
    if driver_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Driver must be specified on order or in payload",
        )

    new_status_id = await _get_status_id(session, "new")
    task = DriverTask(
        order_id=order_id,
        driver_id=driver_id,
        title=payload.title,
        description=payload.description,
        status_id=new_status_id,
    )
    session.add(task)
    await session.commit()
    await session.refresh(task, attribute_names=["status"])
    return task


@router.get("/orders/{order_id}/tasks", response_model=list[DriverTaskRead])
async def list_order_tasks(
    order_id: int,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("dispatcher", "manager", "admin")),
) -> list[DriverTask]:
    result = await session.execute(
        select(DriverTask)
        .where(DriverTask.order_id == order_id)
        .options(selectinload(DriverTask.status))
    )
    return list(result.scalars().all())


@router.get("/driver/tasks", response_model=list[DriverTaskRead])
async def list_driver_tasks(
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("driver")),
) -> list[DriverTaskRead]:
    result = await session.execute(
        select(DriverTask)
        .where(DriverTask.driver_id == current_user.id)
        .options(
            selectinload(DriverTask.status),
            selectinload(DriverTask.order).selectinload(Order.request),
        )
    )
    tasks = list(result.scalars().all())
    return [
        DriverTaskRead(
            id=task.id,
            order_id=task.order_id,
            driver_id=task.driver_id,
            vehicle_id=task.order.vehicle_id if task.order else None,
            is_paid=task.order.request.is_paid if task.order and task.order.request else False,
            title=task.title,
            description=task.description,
            status_name=task.status.name if task.status else "",
            created_at=task.created_at,
            updated_at=task.updated_at,
            completed_at=task.completed_at,
        )
        for task in tasks
    ]


@router.post("/driver/tasks/{task_id}/start", response_model=DriverTaskRead)
async def start_task(
    task_id: int,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("driver")),
) -> DriverTask:
    task = await _get_task(session, task_id)
    if task is None or task.driver_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    in_progress_id = await _get_status_id(session, "in_progress")
    task.status_id = in_progress_id
    task.updated_at = datetime.utcnow()
    session.add(task)
    await session.commit()
    await session.refresh(task, attribute_names=["status"])
    return task


@router.post("/driver/tasks/{task_id}/complete", response_model=DriverTaskRead)
async def complete_task(
    task_id: int,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("driver")),
) -> DriverTask:
    task = await _get_task(session, task_id)
    if task is None or task.driver_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    done_id = await _get_status_id(session, "done")
    task.status_id = done_id
    task.updated_at = datetime.utcnow()
    task.completed_at = datetime.utcnow()
    session.add(task)
    await session.commit()
    await session.refresh(task, attribute_names=["status"])
    return task
