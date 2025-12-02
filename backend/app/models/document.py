from __future__ import annotations

from datetime import datetime
from typing import Optional

from sqlalchemy import (
    Column,
    DateTime,
    ForeignKey,
    Integer,
    LargeBinary,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.request import Order
from app.models.user import User


class DocumentType(Base):
    __tablename__ = "document_types"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)

    documents: Mapped[list["Document"]] = relationship(back_populates="document_type")


class SignatureType(Base):
    __tablename__ = "signature_types"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)

    signatures: Mapped[list["DocumentSignature"]] = relationship(
        back_populates="signature_type"
    )


class Document(Base):
    __tablename__ = "documents"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    order_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("orders.id", ondelete="CASCADE", onupdate="CASCADE"), nullable=False
    )
    document_type_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("document_types.id", onupdate="CASCADE"), nullable=False
    )
    file_data: Mapped[bytes] = mapped_column(LargeBinary, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=datetime.utcnow)

    order: Mapped[Order] = relationship(back_populates="documents")
    document_type: Mapped[DocumentType] = relationship(back_populates="documents")
    signatures: Mapped[list["DocumentSignature"]] = relationship(
        back_populates="document", cascade="all, delete-orphan"
    )

    @property
    def document_type_name(self) -> str:
        return self.document_type.name if self.document_type else ""


class DocumentSignature(Base):
    __tablename__ = "document_signatures"
    __table_args__ = (
        UniqueConstraint("document_id", "user_id", name="uq_document_user_signature"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    document_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("documents.id", ondelete="CASCADE", onupdate="CASCADE"), nullable=False
    )
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", onupdate="CASCADE"), nullable=False
    )
    role_at_signing: Mapped[Optional[str]] = mapped_column(String(50))
    signature_type_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("signature_types.id", onupdate="CASCADE"), nullable=False
    )
    signed_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=datetime.utcnow)

    document: Mapped[Document] = relationship(back_populates="signatures")
    user: Mapped[User] = relationship()
    signature_type: Mapped[SignatureType] = relationship(back_populates="signatures")
