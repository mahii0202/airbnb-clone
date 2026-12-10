"""Display currencies with reference exchange rates.

Rates: European Central Bank reference rates via api.frankfurter.dev, dated 2026-12-10.
AED isn't published by the ECB; it is derived from its fixed USD peg (3.6725 AED = 1 USD).
To refresh rates later, add a new migration that updates these rows.

Revision ID: 0002
Revises: 0001
"""

from collections.abc import Sequence
from datetime import date

import sqlalchemy as sa

from alembic import op

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

RATE_DATE = date(2026, 12, 10)

# code, name, symbol, units per 1,000,000 INR
CURRENCIES = [
    ("INR", "Indian rupee", "₹", 1_000_000),
    ("AED", "UAE dirham", "AED", 39_582),
    ("AUD", "Australian dollar", "$", 16_370),
    ("BRL", "Brazilian real", "R$", 61_566),
    ("CAD", "Canadian dollar", "$", 15_421),
    ("CHF", "Swiss franc", "CHF", 9_258),
    ("CNY", "Chinese yuan", "¥", 71_916),
    ("CZK", "Czech koruna", "Kč", 243_010),
    ("DKK", "Danish krone", "kr", 74_213),
    ("EUR", "Euro", "€", 9_930),
    ("GBP", "British pound", "£", 8_283),
    ("HKD", "Hong Kong dollar", "$", 84_408),
    ("HUF", "Hungarian forint", "Ft", 3_650_400),
    ("IDR", "Indonesian rupiah", "Rp", 198_130_000),
    ("ILS", "Israeli new shekel", "₪", 35_384),
    ("ISK", "Icelandic króna", "kr", 1_358_400),
    ("JPY", "Japanese yen", "¥", 1_737_500),
    ("KRW", "South Korean won", "₩", 14_251_700),
    ("MXN", "Mexican peso", "$", 213_630),
    ("MYR", "Malaysian ringgit", "RM", 44_699),
    ("NOK", "Norwegian krone", "kr", 105_730),
    ("NZD", "New Zealand dollar", "$", 19_926),
    ("PHP", "Philippine peso", "₱", 690_420),
    ("PLN", "Polish złoty", "zł", 44_281),
    ("RON", "Romanian leu", "lei", 53_118),
    ("SEK", "Swedish krona", "kr", 111_950),
    ("SGD", "Singapore dollar", "$", 13_936),
    ("THB", "Thai baht", "฿", 365_070),
    ("TRY", "Turkish lira", "₺", 550_760),
    ("USD", "United States dollar", "$", 10_778),
    ("ZAR", "South African rand", "R", 187_770),
]


def upgrade() -> None:
    table = op.create_table(
        "currencies",
        sa.Column("code", sa.String(length=3), nullable=False),
        sa.Column("name", sa.String(length=60), nullable=False),
        sa.Column("symbol", sa.String(length=8), nullable=False),
        sa.Column("per_million_inr", sa.Integer(), nullable=False),
        sa.Column("rate_date", sa.Date(), nullable=False),
        sa.CheckConstraint("per_million_inr > 0", name=op.f("ck_currencies_rate_positive")),
        sa.PrimaryKeyConstraint("code", name=op.f("pk_currencies")),
    )
    op.bulk_insert(
        table,
        [
            {"code": c, "name": n, "symbol": s, "per_million_inr": r, "rate_date": RATE_DATE}
            for c, n, s, r in CURRENCIES
        ],
    )


def downgrade() -> None:
    op.drop_table("currencies")
