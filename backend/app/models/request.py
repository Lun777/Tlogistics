from __future__ import annotations

from datetime import datetime, date
from typing import Optional

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    Numeric,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.user import User


class RequestStatus(Base):
    __tablename__ = "request_statuses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)

    requests: Mapped[list["Request"]] = relationship(back_populates="status")


class OrderStatus(Base):
    __tablename__ = "order_statuses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)

    orders: Mapped[list["Order"]] = relationship(back_populates="status")


class VehicleType(Base):
    __tablename__ = "vehicle_types"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    base_tariff: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)

    tariffs: Mapped[list["Tariff"]] = relationship(back_populates="vehicle_type")
    vehicles: Mapped[list["Vehicle"]] = relationship(back_populates="vehicle_type")


class CargoType(Base):
    __tablename__ = "cargo_types"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    tariff_coef: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)

    cargos: Mapped[list["Cargo"]] = relationship(back_populates="cargo_type")
    tariffs: Mapped[list["Tariff"]] = relationship(back_populates="cargo_type")


class Address(Base):
    __tablename__ = "addresses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    full_address: Mapped[str] = mapped_column(Text, nullable=False)
    city: Mapped[str] = mapped_column(String(100), nullable=False)
    region: Mapped[Optional[str]] = mapped_column(String(100))
    country: Mapped[str] = mapped_column(String(100), nullable=False)
    postal_code: Mapped[Optional[str]] = mapped_column(String(20))
    latitude: Mapped[Optional[float]] = mapped_column()
    longitude: Mapped[Optional[float]] = mapped_column()

    pickup_requests: Mapped[list["Request"]] = relationship(
        back_populates="pickup_address", foreign_keys="Request.pickup_address_id"
    )
    delivery_requests: Mapped[list["Request"]] = relationship(
        back_populates="delivery_address", foreign_keys="Request.delivery_address_id"
    )
    routes_start: Mapped[list["Route"]] = relationship(
        back_populates="start_address", foreign_keys="Route.start_address_id"
    )
    routes_end: Mapped[list["Route"]] = relationship(
        back_populates="end_address", foreign_keys="Route.end_address_id"
    )


class Cargo(Base):
    __tablename__ = "cargos"

    __table_args__ = (
        CheckConstraint("weight > 0", name="cargos_weight_positive"),
        CheckConstraint("volume > 0", name="cargos_volume_positive"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    cargo_type_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("cargo_types.id", onupdate="CASCADE"), nullable=False
    )
    weight: Mapped[float] = mapped_column("weight", Numeric(10, 3), nullable=False)
    volume: Mapped[float] = mapped_column("volume", Numeric(10, 6), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text)
    special_requirements: Mapped[Optional[str]] = mapped_column(Text)

    cargo_type: Mapped[CargoType] = relationship(back_populates="cargos")
    requests: Mapped[list["Request"]] = relationship(back_populates="cargo")
    orders: Mapped[list["Order"]] = relationship(back_populates="cargo")


class Vehicle(Base):
    __tablename__ = "vehicles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    license_plate: Mapped[str] = mapped_column(String(20), unique=True, nullable=False)
    vehicle_type_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("vehicle_types.id", onupdate="CASCADE"), nullable=False
    )
    capacity_weight: Mapped[float] = mapped_column(Numeric(10, 3), nullable=False)
    capacity_volume: Mapped[float] = mapped_column(Numeric(10, 6), nullable=False)
    current_driver_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", onupdate="CASCADE")
    )
    is_available: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    year_of_manufacture: Mapped[int] = mapped_column(Integer, nullable=False)

    vehicle_type: Mapped[VehicleType] = relationship(back_populates="vehicles")
    orders: Mapped[list["Order"]] = relationship(back_populates="vehicle")


class Tariff(Base):
    __tablename__ = "tariffs"

    __table_args__ = (
        CheckConstraint("price > 0", name="tariffs_price_positive"),
        CheckConstraint("min_cost >= 0", name="tariffs_min_cost_positive"),
        CheckConstraint("active_until >= active_from", name="tariffs_date_range_valid"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    vehicle_type_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("vehicle_types.id", onupdate="CASCADE"), nullable=False
    )
    cargo_type_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("cargo_types.id", onupdate="CASCADE"), nullable=False
    )
    price: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    min_cost: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    active_from: Mapped[date] = mapped_column(Date, nullable=False)
    active_until: Mapped[date] = mapped_column(Date, nullable=False)

    vehicle_type: Mapped[VehicleType] = relationship(back_populates="tariffs")
    cargo_type: Mapped[CargoType] = relationship(back_populates="tariffs")


class Route(Base):
    __tablename__ = "routes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    start_address_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("addresses.id", onupdate="CASCADE"), nullable=False
    )
    end_address_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("addresses.id", onupdate="CASCADE"), nullable=False
    )
    distance: Mapped[Optional[float]] = mapped_column(Numeric(10, 2))
    estimated_duration_minutes: Mapped[Optional[int]] = mapped_column(Integer)
    polyline_path: Mapped[Optional[str]] = mapped_column(Text)
    waypoints: Mapped[Optional[dict]] = mapped_column(JSON)

    start_address: Mapped[Address] = relationship(
        back_populates="routes_start", foreign_keys=[start_address_id]
    )
    end_address: Mapped[Address] = relationship(
        back_populates="routes_end", foreign_keys=[end_address_id]
    )
    orders: Mapped[list["Order"]] = relationship(back_populates="route")


class Request(Base):
    __tablename__ = "requests"

    __table_args__ = (
        CheckConstraint("calc_cost IS NULL OR calc_cost >= 0", name="requests_cost_valid"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    customer_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", onupdate="CASCADE"), nullable=False
    )
    pickup_address_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("addresses.id", onupdate="CASCADE"), nullable=False
    )
    delivery_address_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("addresses.id", onupdate="CASCADE"), nullable=False
    )
    cargo_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("cargos.id", onupdate="CASCADE"), nullable=False
    )
    delivery_date: Mapped[Optional[datetime]] = mapped_column(DateTime)
    status_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("request_statuses.id", onupdate="CASCADE"), nullable=False
    )
    calc_cost: Mapped[Optional[float]] = mapped_column(Numeric(10, 2))
    manager_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", onupdate="CASCADE")
    )
    is_paid: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=datetime.utcnow
    )

    customer: Mapped[User] = relationship(
        foreign_keys=[customer_id], backref="requests"
    )
    manager: Mapped[Optional[User]] = relationship(
        foreign_keys=[manager_id], backref="managed_requests"
    )
    pickup_address: Mapped[Address] = relationship(
        back_populates="pickup_requests", foreign_keys=[pickup_address_id]
    )
    delivery_address: Mapped[Address] = relationship(
        back_populates="delivery_requests", foreign_keys=[delivery_address_id]
    )
    cargo: Mapped[Cargo] = relationship(back_populates="requests")
    status: Mapped[RequestStatus] = relationship(back_populates="requests")
    orders: Mapped[list["Order"]] = relationship(back_populates="request")

    @property
    def status_name(self) -> str:
        return self.status.name if self.status else ""


class Order(Base):
    __tablename__ = "orders"

    __table_args__ = (
        CheckConstraint("final_cost IS NULL OR final_cost >= 0", name="orders_cost_valid"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    request_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("requests.id", ondelete="RESTRICT", onupdate="CASCADE"),
        nullable=False,
    )
    manager_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", onupdate="CASCADE")
    )
    driver_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", onupdate="CASCADE")
    )
    vehicle_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("vehicles.id", onupdate="CASCADE")
    )
    route_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("routes.id", onupdate="CASCADE")
    )
    cargo_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("cargos.id", onupdate="CASCADE"), nullable=False
    )
    final_cost: Mapped[Optional[float]] = mapped_column(Numeric(10, 2))
    status_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("order_statuses.id", onupdate="CASCADE"), nullable=False
    )
    completion_date: Mapped[Optional[datetime]] = mapped_column(DateTime)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=datetime.utcnow
    )

    request: Mapped[Request] = relationship(back_populates="orders")
    manager: Mapped[Optional[User]] = relationship(
        foreign_keys=[manager_id], backref="orders_managed"
    )
    driver: Mapped[Optional[User]] = relationship(
        foreign_keys=[driver_id], backref="orders_driven"
    )
    vehicle: Mapped[Optional[Vehicle]] = relationship(back_populates="orders")
    route: Mapped[Optional[Route]] = relationship(back_populates="orders")
    cargo: Mapped[Cargo] = relationship(back_populates="orders")
    status: Mapped[OrderStatus] = relationship(back_populates="orders")
    documents: Mapped[list["Document"]] = relationship(
        "Document", back_populates="order", cascade="all, delete-orphan"
    )
    locations: Mapped[list["VehicleLocation"]] = relationship(
        "VehicleLocation", back_populates="order", cascade="all, delete-orphan"
    )
    events: Mapped[list["OrderEvent"]] = relationship(
        "OrderEvent", back_populates="order", cascade="all, delete-orphan"
    )
    tasks: Mapped[list["DriverTask"]] = relationship(
        "DriverTask", back_populates="order", cascade="all, delete-orphan"
    )

    @property
    def status_name(self) -> str:
        return self.status.name if self.status else ""

    @property
    def pickup_address(self) -> Address | None:
        return self.request.pickup_address if self.request else None

    @property
    def delivery_address(self) -> Address | None:
        return self.request.delivery_address if self.request else None

    @property
    def is_paid(self) -> bool:
        return bool(self.request.is_paid) if self.request else False
