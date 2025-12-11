from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.session import get_session
from app.deps.auth import require_roles
from app.models.request import Address, Cargo, Order, OrderStatus, Request, RequestStatus, Route, Vehicle
from app.models.document import Document, DocumentType
from app.models.task import DriverTask, DriverTaskStatus
from app.models.user import User, UserRole
from app.schemas.request import (
    ApproveRequestPayload,
    CostCalculationRequest,
    CostCalculationResponse,
    RequestCreate,
    RequestRead,
)
from app.schemas.order import OrderRead
from app.services.request_service import calculate_cost, get_status_id

router = APIRouter(prefix="/api/v1/requests", tags=["requests"])


async def _create_address(session: AsyncSession, data: dict) -> Address:
    address = Address(**data)
    session.add(address)
    await session.flush()
    return address


async def _get_request_by_id(session: AsyncSession, request_id: int) -> Request | None:
    result = await session.execute(
        select(Request)
        .where(Request.id == request_id)
        .options(
            selectinload(Request.pickup_address),
            selectinload(Request.delivery_address),
            selectinload(Request.cargo),
            selectinload(Request.status),
        )
    )
    return result.scalar_one_or_none()


@router.post("/calculate", response_model=CostCalculationResponse)
async def calculate(
    payload: CostCalculationRequest, session: AsyncSession = Depends(get_session)
) -> CostCalculationResponse:
    cost = await calculate_cost(
        session,
        distance_km=payload.distance_km,
        cargo_type_id=payload.cargo_type_id,
        vehicle_type_id=payload.vehicle_type_id,
    )
    return CostCalculationResponse(cost=cost)


@router.post("", response_model=RequestRead, status_code=status.HTTP_201_CREATED)
async def create_request(
    payload: RequestCreate,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("customer")),
) -> Request:
    submitted_status_id = await get_status_id(session, "submitted")

    pickup_address = await _create_address(session, payload.pickup_address.model_dump())
    delivery_address = await _create_address(session, payload.delivery_address.model_dump())

    cargo = Cargo(**payload.cargo.model_dump())
    session.add(cargo)
    await session.flush()

    calc_cost: Optional[float] = None
    if payload.distance_km:
        try:
            calc_cost = await calculate_cost(
                session,
                distance_km=payload.distance_km,
                cargo_type_id=payload.cargo.cargo_type_id,
                vehicle_type_id=payload.vehicle_type_id,
            )
        except HTTPException as exc:
            if exc.status_code == status.HTTP_404_NOT_FOUND:
                calc_cost = None
            else:
                raise

    request = Request(
        customer_id=current_user.id,
        pickup_address_id=pickup_address.id,
        delivery_address_id=delivery_address.id,
        cargo_id=cargo.id,
        delivery_date=payload.delivery_date,
        status_id=submitted_status_id,
        calc_cost=calc_cost,
    )
    session.add(request)
    await session.commit()
    await session.refresh(
        request,
        attribute_names=["pickup_address", "delivery_address", "cargo", "status"],
    )
    return request


@router.get("/my", response_model=list[RequestRead])
async def list_my_requests(
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("customer")),
) -> list[Request]:
    result = await session.execute(
        select(Request)
        .where(Request.customer_id == current_user.id)
        .options(
            selectinload(Request.pickup_address),
            selectinload(Request.delivery_address),
            selectinload(Request.cargo),
            selectinload(Request.status),
        )
        .order_by(Request.created_at.desc())
    )
    return list(result.scalars().all())


@router.get("", response_model=list[RequestRead])
async def list_requests(
    status_name: Optional[str] = Query(default=None),
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("manager", "admin")),
) -> list[Request]:
    query = (
        select(Request)
        .options(
            selectinload(Request.pickup_address),
            selectinload(Request.delivery_address),
            selectinload(Request.cargo),
            selectinload(Request.status),
        )
        .order_by(Request.created_at.desc())
    )
    if status_name:
        status_id = await get_status_id(session, status_name)
        query = query.where(Request.status_id == status_id)

    result = await session.execute(query)
    return list(result.scalars().all())


@router.get("/{request_id}", response_model=RequestRead)
async def get_request(
    request_id: int,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("customer", "manager", "admin", "accountant")),
) -> Request:
    req = await _get_request_by_id(session, request_id)
    if req is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Request not found")

    if current_user.role and current_user.role.name == "customer" and req.customer_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    return req


@router.post("/{request_id}/approve", response_model=RequestRead)
async def approve_request(
    request_id: int,
    payload: ApproveRequestPayload,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("manager", "admin")),
) -> Request:
    req = await _get_request_by_id(session, request_id)
    if req is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Request not found")

    # Validate driver exists and has driver role
    driver = await session.get(User, payload.driver_id, options=[selectinload(User.role)])
    if driver is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Driver not found")
    if driver.role is None or driver.role.name != "driver":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="User is not a driver")
    if not driver.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Driver is not active")

    # Validate vehicle exists and is available
    vehicle = await session.get(Vehicle, payload.vehicle_id)
    if vehicle is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vehicle not found")
    if not vehicle.is_available:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Vehicle is not available")

    approved_status_id = await get_status_id(session, "approved")
    created_order_status_id = await session.scalar(
        select(OrderStatus.id).where(OrderStatus.name == "created")
    )
    if created_order_status_id is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Order status 'created' not configured",
        )

    req.status_id = approved_status_id
    req.manager_id = current_user.id
    session.add(req)
    await session.flush()

    # Create route from pickup to delivery addresses
    route = Route(
        start_address_id=req.pickup_address_id,
        end_address_id=req.delivery_address_id,
    )
    session.add(route)
    await session.flush()

    order = Order(
        request_id=req.id,
        manager_id=current_user.id,
        driver_id=payload.driver_id,
        vehicle_id=payload.vehicle_id,
        route_id=route.id,
        cargo_id=req.cargo_id,
        status_id=created_order_status_id,
    )
    session.add(order)
    await session.flush()

    # Mark vehicle as unavailable
    vehicle.is_available = False
    vehicle.current_driver_id = payload.driver_id
    session.add(vehicle)

    # Create driver task
    new_task_status_id = await session.scalar(
        select(DriverTaskStatus.id).where(DriverTaskStatus.name == "new")
    )
    if new_task_status_id:
        task = DriverTask(
            order_id=order.id,
            driver_id=payload.driver_id,
            title=f"Доставка заказа #{order.id}",
            description=f"Маршрут: {req.pickup_address.city} → {req.delivery_address.city}",
            status_id=new_task_status_id,
        )
        session.add(task)

    contract_type = await session.scalar(select(DocumentType).where(DocumentType.name == "contract"))
    if contract_type:
        contract_body = (
            f"Contract for Order #{order.id}\n"
            f"Request #{req.id}\n"
            f"Customer ID: {req.customer_id}\n"
            f"Cargo ID: {req.cargo_id}\n"
            f"Driver ID: {payload.driver_id}\n"
            f"Vehicle ID: {payload.vehicle_id}\n"
        ).encode("utf-8")
        contract_doc = Document(order_id=order.id, document_type_id=contract_type.id, file_data=contract_body)
        session.add(contract_doc)

    await session.commit()
    await session.refresh(
        req,
        attribute_names=["pickup_address", "delivery_address", "cargo", "status"],
    )
    return req


@router.post("/{request_id}/reject", response_model=RequestRead)
async def reject_request(
    request_id: int,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("manager", "admin")),
) -> Request:
    req = await _get_request_by_id(session, request_id)
    if req is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Request not found")

    rejected_status_id = await get_status_id(session, "rejected")
    req.status_id = rejected_status_id
    req.manager_id = current_user.id
    session.add(req)
    await session.commit()
    await session.refresh(
        req,
        attribute_names=["pickup_address", "delivery_address", "cargo", "status"],
    )
    return req


@router.get("/{request_id}/order", response_model=OrderRead)
async def get_request_order(
    request_id: int,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("customer", "manager", "admin", "accountant")),
) -> Order:
    req = await _get_request_by_id(session, request_id)
    if req is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Request not found")
    if current_user.role and current_user.role.name == "customer" and req.customer_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    result = await session.execute(
        select(Order)
        .where(Order.request_id == request_id)
        .options(
            selectinload(Order.cargo),
            selectinload(Order.request).selectinload(Request.pickup_address),
            selectinload(Order.request).selectinload(Request.delivery_address),
            selectinload(Order.status),
            selectinload(Order.documents).selectinload(Document.document_type),
        )
    )
    order = result.scalar_one_or_none()
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    return order
