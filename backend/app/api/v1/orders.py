from __future__ import annotations

import base64
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Response, UploadFile, File, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.session import get_session
from app.deps.auth import require_roles
from app.models.document import Document, DocumentSignature, DocumentType, SignatureType
from app.models.request import Order, OrderStatus, Request
from app.models.user import User
from app.schemas.order import (
    DocumentCreateRequest,
    DocumentRead,
    OrderAssignRequest,
    OrderMarkPaidRequest,
    OrderStatusUpdateRequest,
    OrderRead,
    OrdersSummary,
)

router = APIRouter(prefix="/api/v1/orders", tags=["orders"])


async def _get_order(session: AsyncSession, order_id: int) -> Order | None:
    result = await session.execute(
        select(Order)
        .where(Order.id == order_id)
        .options(
            selectinload(Order.cargo),
            selectinload(Order.request).selectinload(Request.pickup_address),
            selectinload(Order.request).selectinload(Request.delivery_address),
            selectinload(Order.status),
            selectinload(Order.documents).selectinload(Document.document_type),
        )
    )
    return result.scalar_one_or_none()


async def _get_order_status_id(session: AsyncSession, name: str) -> int:
    status_id = await session.scalar(select(OrderStatus.id).where(OrderStatus.name == name))
    if status_id is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Order status '{name}' not configured",
        )
    return status_id


@router.get("", response_model=list[OrderRead])
async def list_orders(
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("manager", "admin", "accountant")),
) -> list[Order]:
    result = await session.execute(
        select(Order)
        .options(
            selectinload(Order.cargo),
            selectinload(Order.request).selectinload(Request.pickup_address),
            selectinload(Order.request).selectinload(Request.delivery_address),
            selectinload(Order.status),
            selectinload(Order.documents).selectinload(Document.document_type),
        )
        .order_by(Order.created_at.desc())
    )
    return list(result.scalars().all())


@router.get("/my", response_model=list[OrderRead])
async def list_my_orders(
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("customer")),
) -> list[Order]:
    result = await session.execute(
        select(Order)
        .join(Request)
        .where(Request.customer_id == current_user.id)
        .options(
            selectinload(Order.cargo),
            selectinload(Order.request).selectinload(Request.pickup_address),
            selectinload(Order.request).selectinload(Request.delivery_address),
            selectinload(Order.status),
            selectinload(Order.documents).selectinload(Document.document_type),
        )
        .order_by(Order.created_at.desc())
    )
    return list(result.scalars().all())


@router.get("/{order_id}", response_model=OrderRead)
async def get_order(
    order_id: int,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("manager", "admin", "customer", "accountant")),
) -> Order:
    order = await _get_order(session, order_id)
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    if current_user.role and current_user.role.name == "customer" and order.request.customer_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")
    return order


@router.post("/{order_id}/assign", response_model=OrderRead)
async def assign_order(
    order_id: int,
    payload: OrderAssignRequest,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("manager", "admin")),
) -> Order:
    order = await _get_order(session, order_id)
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")

    assigned_status_id = await session.scalar(
        select(OrderStatus.id).where(OrderStatus.name == "assigned")
    )
    if assigned_status_id is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Order status 'assigned' not configured",
        )

    order.driver_id = payload.driver_id
    order.vehicle_id = payload.vehicle_id
    order.status_id = assigned_status_id
    session.add(order)
    await session.commit()
    return await _get_order(session, order_id)


@router.post("/{order_id}/mark-paid", response_model=OrderRead)
async def mark_paid(
    order_id: int,
    payload: OrderMarkPaidRequest,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("manager", "admin", "customer")),
) -> Order:
    order = await _get_order(session, order_id)
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")

    if current_user.role and current_user.role.name == "customer":
        if order.request.customer_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")

    order.request.is_paid = payload.is_paid
    session.add(order.request)
    await session.commit()
    return await _get_order(session, order_id)


@router.post("/{order_id}/start", response_model=OrderRead)
async def start_order(
    order_id: int,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("manager", "dispatcher", "admin")),
) -> Order:
    order = await _get_order(session, order_id)
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")

    if not order.request.is_paid:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Order is not paid")
    if order.driver_id is None or order.vehicle_id is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Assign driver and vehicle first")

    in_transit_status_id = await _get_order_status_id(session, "in_transit")
    order.status_id = in_transit_status_id
    session.add(order)
    await session.commit()
    return await _get_order(session, order_id)


@router.post("/{order_id}/complete", response_model=OrderRead)
async def complete_order(
    order_id: int,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("manager", "admin", "customer")),
) -> Order:
    order = await _get_order(session, order_id)
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")

    if current_user.role and current_user.role.name == "customer":
        if order.request.customer_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")

    consignment_type_id = await session.scalar(select(DocumentType.id).where(DocumentType.name == "consignment_note"))
    if consignment_type_id:
        has_ttn = await session.scalar(
            select(Document.id).where(Document.order_id == order.id, Document.document_type_id == consignment_type_id)
        )
        if has_ttn is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Consignment note (TTN) is required to complete order",
            )

    completed_status_id = await _get_order_status_id(session, "completed")
    order.status_id = completed_status_id
    session.add(order)

    acceptance_type = await session.scalar(
        select(DocumentType).where(DocumentType.name == "acceptance_act")
    )
    if acceptance_type:
        acceptance_body = (
            f"Acceptance act for Order #{order.id}\n"
            f"Request #{order.request_id}\n"
        ).encode("utf-8")
        acceptance_doc = Document(
            order_id=order.id, document_type_id=acceptance_type.id, file_data=acceptance_body
        )
        session.add(acceptance_doc)

    await session.commit()
    return await _get_order(session, order_id)


@router.get("/{order_id}/documents", response_model=list[DocumentRead])
async def list_documents(
    order_id: int,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("manager", "admin", "customer", "driver", "accountant")),
) -> list[Document]:
    order = await _get_order(session, order_id)
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    if current_user.role and current_user.role.name == "customer":
        if order.request.customer_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")
    return order.documents


@router.get("/report/summary", response_model=OrdersSummary)
async def orders_summary(
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("manager", "admin", "accountant")),
) -> OrdersSummary:
    status_rows = await session.execute(
        select(OrderStatus.name, func.count(Order.id))
        .join(Order.status)
        .group_by(OrderStatus.name)
    )
    by_status: dict[str, int] = {row[0]: row[1] for row in status_rows}
    total = sum(by_status.values())

    unpaid_count = await session.scalar(
        select(func.count(Order.id)).join(Request).where(Request.is_paid.is_(False))
    )
    total_final_cost = await session.scalar(select(func.coalesce(func.sum(Order.final_cost), 0)))

    return OrdersSummary(
        total=total,
        by_status=by_status,
        unpaid_count=int(unpaid_count or 0),
        total_final_cost=float(total_final_cost or 0),
    )


def _generate_contract_content(order: Order) -> bytes:
    text = (
        f"Contract for Order #{order.id}\n"
        f"Customer: {order.request.customer_id}\n"
        f"Cargo ID: {order.cargo_id}\n"
        f"Created at: {order.created_at.isoformat()}\n"
    )
    return text.encode("utf-8")


@router.post("/{order_id}/documents/contract", response_model=DocumentRead)
async def create_contract_document(
    order_id: int,
    payload: DocumentCreateRequest,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("manager", "admin")),
) -> Document:
    order = await _get_order(session, order_id)
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")

    contract_type = await session.scalar(
        select(DocumentType).where(DocumentType.name == "contract")
    )
    if contract_type is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Document type 'contract' not configured",
        )

    content = payload.content.encode("utf-8") if payload.content else _generate_contract_content(order)
    doc = Document(
        order_id=order.id,
        document_type_id=contract_type.id,
        file_data=content,
    )
    session.add(doc)
    await session.commit()
    await session.refresh(doc, attribute_names=["document_type"])
    return doc


@router.post("/{order_id}/documents/consignment", response_model=DocumentRead)
async def create_consignment_note(
    order_id: int,
    file: UploadFile = File(...),
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("accountant", "manager", "admin")),
) -> Document:
    order = await _get_order(session, order_id)
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")

    doc_type = await session.scalar(select(DocumentType).where(DocumentType.name == "consignment_note"))
    if doc_type is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Document type 'consignment_note' not configured",
        )

    content = await file.read()
    if not content:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="TTN file is empty")
    doc = Document(order_id=order.id, document_type_id=doc_type.id, file_data=content)
    session.add(doc)
    await session.commit()
    await session.refresh(doc, attribute_names=["document_type"])
    return doc


@router.get("/{order_id}/documents/{document_id}/download")
async def download_document(
    order_id: int,
    document_id: int,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("manager", "admin", "customer", "driver", "accountant")),
) -> Response:
    order = await _get_order(session, order_id)
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    if current_user.role and current_user.role.name == "customer":
        if order.request.customer_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")

    doc = next((d for d in order.documents if d.id == document_id), None)
    if doc is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

    return Response(
        content=doc.file_data,
        media_type="application/octet-stream",
        headers={"Content-Disposition": f'attachment; filename="document-{doc.id}.bin"'},
    )


@router.post("/{order_id}/documents/{document_id}/sign", status_code=status.HTTP_201_CREATED)
async def sign_document(
    order_id: int,
    document_id: int,
    signature_type: str,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(require_roles("manager", "admin", "customer", "driver")),
) -> dict:
    order = await _get_order(session, order_id)
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
    if current_user.role and current_user.role.name == "customer":
        if order.request.customer_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")

    doc = next((d for d in order.documents if d.id == document_id), None)
    if doc is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

    sig_type = await session.scalar(select(SignatureType).where(SignatureType.name == signature_type))
    if sig_type is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Signature type not found"
        )

    signature = DocumentSignature(
        document_id=doc.id,
        user_id=current_user.id,
        role_at_signing=current_user.role.name if current_user.role else None,
        signature_type_id=sig_type.id,
    )
    session.add(signature)
    await session.commit()
    return {"detail": "signed"}
