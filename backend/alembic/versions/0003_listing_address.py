"""Private street address and postal code for listings.

Hosts give the full address when they list a place; guests see only the area until they
book, as on Airbnb. Nullable because listings created before this column have none.

Revision ID: 0003
Revises: 0002
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0003"
down_revision: str | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    with op.batch_alter_table("listings") as batch:
        batch.add_column(sa.Column("street_address", sa.String(200), nullable=True))
        batch.add_column(sa.Column("postal_code", sa.String(12), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("listings") as batch:
        batch.drop_column("postal_code")
        batch.drop_column("street_address")
