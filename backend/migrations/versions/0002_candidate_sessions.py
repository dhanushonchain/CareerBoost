"""Short-lived candidate session storage for the hosted demo."""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB, UUID

revision = "0002_candidate_sessions"
down_revision = "0001_foundation"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "candidate_sessions",
        sa.Column("id", UUID(as_uuid=True), primary_key=True),
        sa.Column("data", JSONB, nullable=False),
        sa.Column("expires_at", sa.BigInteger, nullable=False),
    )
    op.create_index("ix_candidate_sessions_expires_at", "candidate_sessions", ["expires_at"])


def downgrade() -> None:
    op.drop_index("ix_candidate_sessions_expires_at", table_name="candidate_sessions")
    op.drop_table("candidate_sessions")
