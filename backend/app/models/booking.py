from datetime import date, datetime

from sqlalchemy import CheckConstraint, ForeignKey, Index, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, CreatedAtMixin
from app.models.listing import Listing
from app.models.user import User

BOOKING_STATUSES = ("confirmed", "cancelled")


class Booking(CreatedAtMixin, Base):
    """A reservation. Dates are half-open: [check_in, check_out).

    The price columns are a snapshot taken when the booking is made, so a host changing
    their price later never changes what a guest already agreed to pay.
    """

    __tablename__ = "bookings"
    __table_args__ = (
        CheckConstraint("check_out > check_in", name="dates_order"),
        CheckConstraint("nights = julianday(check_out) - julianday(check_in)", name="nights_match"),
        CheckConstraint("adults >= 1", name="adults_min"),
        CheckConstraint("children >= 0 AND infants >= 0 AND pets >= 0", name="guests_min"),
        CheckConstraint("status IN ('confirmed', 'cancelled')", name="status"),
        CheckConstraint(
            "total = nightly_price * nights + cleaning_fee + service_fee + tax_total",
            name="total_matches",
        ),
        # One booking per (guest, idempotency key): a double-clicked Reserve can't book twice.
        UniqueConstraint("guest_id", "idempotency_key"),
        Index("ix_bookings_listing_dates", "listing_id", "check_in", "check_out"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    listing_id: Mapped[int] = mapped_column(ForeignKey("listings.id", ondelete="RESTRICT"))
    guest_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="RESTRICT"), index=True)
    check_in: Mapped[date]
    check_out: Mapped[date]
    adults: Mapped[int]
    children: Mapped[int] = mapped_column(default=0)
    infants: Mapped[int] = mapped_column(default=0)
    pets: Mapped[int] = mapped_column(default=0)
    nightly_price: Mapped[int]
    nights: Mapped[int]
    cleaning_fee: Mapped[int]
    service_fee: Mapped[int]
    tax_total: Mapped[int]
    total: Mapped[int]
    status: Mapped[str] = mapped_column(String(20), default="confirmed")
    idempotency_key: Mapped[str | None] = mapped_column(String(100))
    cancelled_at: Mapped[datetime | None]

    listing: Mapped[Listing] = relationship()
    guest: Mapped[User] = relationship()
    taxes: Mapped[list["BookingTax"]] = relationship(
        back_populates="booking", cascade="all, delete-orphan", order_by="BookingTax.id"
    )
    # The guest's review of this stay, if they wrote one (reviews.booking_id is unique).
    review: Mapped["Review | None"] = relationship(viewonly=True)  # noqa: F821


class BookingTax(CreatedAtMixin, Base):
    """One tax line on a booking's receipt, frozen at booking time."""

    __tablename__ = "booking_taxes"

    id: Mapped[int] = mapped_column(primary_key=True)
    booking_id: Mapped[int] = mapped_column(
        ForeignKey("bookings.id", ondelete="CASCADE"), index=True
    )
    tax_rule_id: Mapped[int | None] = mapped_column(ForeignKey("tax_rules.id", ondelete="SET NULL"))
    name: Mapped[str] = mapped_column(String(100))
    amount_paise: Mapped[int]

    booking: Mapped[Booking] = relationship(back_populates="taxes")
