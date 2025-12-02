from __future__ import annotations

import os

import bcrypt
from sqlalchemy import text

from alembic import op

revision: str = "0003_create_default_admin"
down_revision = "0002_seed_reference_data"
branch_labels = None
depends_on = None


def upgrade() -> None:
    admin_email = os.getenv("DEFAULT_ADMIN_EMAIL", "admin@example.com")
    raw_password = os.getenv("DEFAULT_ADMIN_PASSWORD", "admin123456789")

    password_bytes = raw_password.encode("utf-8")[:72]

    hashed = bcrypt.hashpw(password_bytes, bcrypt.gensalt()).decode("utf-8")

    conn = op.get_bind()
    role_id = conn.execute(
        text("SELECT id FROM user_roles WHERE name = 'admin'")
    ).scalar()
    if role_id is None:
        raise RuntimeError("Role 'admin' not found; ensure seed data is loaded")

    conn.execute(
        text(
            """
            INSERT INTO users (email, password_hash, role_id, is_active)
            VALUES (:email, :hash, :role_id, true)
            ON CONFLICT (email) DO NOTHING
            """
        ),
        {"email": admin_email, "hash": hashed, "role_id": role_id},
    )


def downgrade() -> None:
    conn = op.get_bind()
    conn.execute(
        text("DELETE FROM users WHERE email = :default_email"),
        {"default_email": os.getenv("DEFAULT_ADMIN_EMAIL", "admin@example.com")},
    )
