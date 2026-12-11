from datetime import date

from sqlalchemy import exists, select
from sqlalchemy.orm import Session, selectinload

from app.models import Booking, Listing
from app.repositories.listings import overlapping_booking


def has_overlap(db: Session, listing_id: int, check_in: date, check_out: date) -> bool:
    return bool(
        db.scalar(
            select(
                exists()
                .where(Booking.listing_id == listing_id)
                .where(overlapping_booking(check_in, check_out))
            )
        )
    )


def booked_ranges(db: Session, listing_id: int, start: date, end: date) -> list[Booking]:
    return list(
        db.scalars(
            select(Booking)
            .where(Booking.listing_id == listing_id)
            .where(overlapping_booking(start, end))
            .order_by(Booking.check_in)
        ).all()
    )


def by_idempotency_key(db: Session, guest_id: int, key: str) -> Booking | None:
    return db.scalar(
        select(Booking).where(Booking.guest_id == guest_id, Booking.idempotency_key == key)
    )


def get(db: Session, booking_id: int) -> Booking | None:
    return db.scalar(
        select(Booking)
        .where(Booking.id == booking_id)
        .options(
            selectinload(Booking.taxes),
            selectinload(Booking.listing).selectinload(Listing.photos),
            selectinload(Booking.listing).selectinload(Listing.host),
            selectinload(Booking.review),
            selectinload(Booking.guest),
        )
    )


def for_guest(db: Session, guest_id: int) -> list[Booking]:
    return list(
        db.scalars(
            select(Booking)
            .where(Booking.guest_id == guest_id)
            .options(
                selectinload(Booking.taxes),
                selectinload(Booking.listing).selectinload(Listing.photos),
                selectinload(Booking.listing).selectinload(Listing.host),
                selectinload(Booking.review),
            )
            .order_by(Booking.check_in)
        ).all()
    )


def for_host(db: Session, host_id: int) -> list[Booking]:
    return list(
        db.scalars(
            select(Booking)
            .join(Listing, Listing.id == Booking.listing_id)
            .where(Listing.host_id == host_id)
            .options(
                selectinload(Booking.guest),
                selectinload(Booking.taxes),
                selectinload(Booking.listing).selectinload(Listing.photos),
                selectinload(Booking.listing).selectinload(Listing.host),
                selectinload(Booking.review),
            )
            .order_by(Booking.check_in)
        ).all()
    )


def has_upcoming(db: Session, listing_id: int, today: date) -> bool:
    """Confirmed bookings that haven't finished yet (check-out after today)."""
    return bool(
        db.scalar(
            select(
                exists()
                .where(Booking.listing_id == listing_id)
                .where(Booking.status == "confirmed")
                .where(Booking.check_out > today)
            )
        )
    )


def add(db: Session, booking: Booking) -> Booking:
    db.add(booking)
    db.flush()
    return booking
