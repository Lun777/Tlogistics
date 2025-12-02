from __future__ import annotations

from pathlib import Path

from alembic import op
from sqlalchemy import text

revision: str = "0002_seed_reference_data"
down_revision = "0001_initial_schema"
branch_labels = None
depends_on = None


def _load_seed_sql() -> str:
    candidates = [
        Path(__file__).resolve().parents[3] / "insert_types_and_statuses.sql",
        Path(__file__).resolve().parents[2] / "insert_types_and_statuses.sql",
        Path("/app/insert_types_and_statuses.sql"),
    ]
    for path in candidates:
        if path.exists():
            return path.read_text(encoding="utf-8")
    raise FileNotFoundError("insert_types_and_statuses.sql not found in expected locations")


def upgrade() -> None:
    raw_sql = _load_seed_sql()
    statements = [stmt.strip() for stmt in raw_sql.split(";") if stmt.strip()]
    for stmt in statements:
        op.execute(text(stmt))


def downgrade() -> None:
    op.execute(
        """
        DELETE FROM driver_task_statuses;
        DELETE FROM notification_types;
        DELETE FROM event_types;
        DELETE FROM signature_types;
        DELETE FROM document_types;
        DELETE FROM cargo_types;
        DELETE FROM vehicle_types;
        DELETE FROM order_statuses;
        DELETE FROM request_statuses;
        DELETE FROM user_roles;
        """
    )
