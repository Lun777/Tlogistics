from __future__ import annotations

from pathlib import Path

from alembic import op
from sqlalchemy import text

revision: str = "0001_initial_schema"
down_revision = None
branch_labels = None
depends_on = None


def _load_schema_sql() -> str:
    candidates = [
        Path(__file__).resolve().parents[3] / "create_tables.sql",
        Path(__file__).resolve().parents[2] / "create_tables.sql",
        Path("/app/create_tables.sql"),
    ]
    for path in candidates:
        if path.exists():
            return path.read_text(encoding="utf-8")
    raise FileNotFoundError("create_tables.sql not found in expected locations")


def upgrade() -> None:
    raw_sql = _load_schema_sql()
    statements = [stmt.strip() for stmt in raw_sql.split(";") if stmt.strip()]
    for stmt in statements:
        op.execute(text(stmt))


def downgrade() -> None:
    op.execute("DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;")
