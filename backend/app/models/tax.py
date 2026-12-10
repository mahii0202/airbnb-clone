from datetime import date

from sqlalchemy import CheckConstraint, Index, String
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, CreatedAtMixin

TAX_KINDS = ("percent", "per_unit_night", "per_guest_night", "per_bedroom_night")
TAX_BASES = ("nightly", "accommodation", "accommodation_plus_fees")


class TaxRule(CreatedAtMixin, Base):
    """A guest-facing tax, stored as data so a new rate is a new row, not a code change.

    kind     percent            rate_ppm of a base amount (parts per million: 50_000 = 5%)
             per_unit_night     amount_paise per night
             per_guest_night    amount_paise per guest per night
             per_bedroom_night  amount_paise per bedroom per night
    base     nightly                  nights x nightly price
             accommodation            nightly subtotal + cleaning fee
             accommodation_plus_fees  accommodation + service fee
    Slabs compare the average nightly amount incl. cleaning: above min (exclusive) and at
    most max (inclusive). Seasons are month ranges and may wrap the year (11 -> 3).
    """

    __tablename__ = "tax_rules"
    __table_args__ = (
        CheckConstraint("(rate_ppm IS NULL) != (amount_paise IS NULL)", name="exactly_one_amount"),
        CheckConstraint(
            "kind IN ('percent', 'per_unit_night', 'per_guest_night', 'per_bedroom_night')",
            name="kind",
        ),
        CheckConstraint(
            "base IN ('nightly', 'accommodation', 'accommodation_plus_fees')", name="base"
        ),
        CheckConstraint("(kind = 'percent') = (rate_ppm IS NOT NULL)", name="kind_matches"),
        CheckConstraint(
            "season_from_month IS NULL OR season_from_month BETWEEN 1 AND 12", name="season_from"
        ),
        CheckConstraint(
            "season_to_month IS NULL OR season_to_month BETWEEN 1 AND 12", name="season_to"
        ),
        Index("ix_tax_rules_place", "country", "city"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    country: Mapped[str] = mapped_column(String(100))
    region: Mapped[str | None] = mapped_column(String(100))
    city: Mapped[str | None] = mapped_column(String(100))
    name: Mapped[str] = mapped_column(String(100))
    kind: Mapped[str] = mapped_column(String(30))
    # Parts per million, so rates like 8.875% stay exact integers (88_750).
    rate_ppm: Mapped[int | None]
    amount_paise: Mapped[int | None]
    base: Mapped[str] = mapped_column(String(30), default="accommodation")
    exempt_children: Mapped[bool] = mapped_column(default=False)
    min_avg_nightly: Mapped[int | None]
    max_avg_nightly: Mapped[int | None]
    min_nightly_per_person: Mapped[int | None]
    season_from_month: Mapped[int | None]
    season_to_month: Mapped[int | None]
    surcharge_bps: Mapped[int | None]
    property_type_match: Mapped[str | None] = mapped_column(String(30))
    property_type_exclude: Mapped[str | None] = mapped_column(String(30))
    effective_from: Mapped[date]
    effective_to: Mapped[date | None]
    source_url: Mapped[str] = mapped_column(String(500))
