"""Booking rules: validation, overlap check under a write lock, idempotency, snapshots."""

from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.core import clock
from app.core.db import begin_immediate
from app.core.errors import Conflict, Forbidden, NotFound
from app.models import Booking, BookingTax, User
from app.repositories import bookings as bookings_repo
from app.repositories import taxes as taxes_repo
from app.schemas.booking import BookingIn, BookingOut, GuestMini, ListingMini, TripsOut
from app.schemas.listing import TaxLineOut
from app.services import listings as listing_service
from app.services.pricing import Stay, calculate_quote


def to_out(booking: Booking) -> BookingOut:
    listing = booking.listing
    return BookingOut(
        id=booking.id,
        status=booking.status,
        check_in=booking.check_in,
        check_out=booking.check_out,
        nights=booking.nights,
        adults=booking.adults,
        children=booking.children,
        infants=booking.infants,
        pets=booking.pets,
        nightly_price=booking.nightly_price,
        cleaning_fee=booking.cleaning_fee,
        service_fee=booking.service_fee,
        taxes=[TaxLineOut(name=t.name, amount=t.amount_paise) for t in booking.taxes],
        tax_total=booking.tax_total,
        total=booking.total,
        created_at=booking.created_at,
        listing=ListingMini(
            id=listing.id,
            title=listing.title,
            city=listing.city,
            region=listing.region,
            country=listing.country,
            property_type=listing.property_type,
            place_type=listing.place_type,
            photo_url=listing.photos[0].url if listing.photos else None,
            is_deleted=listing.deleted_at is not None,
            lat=listing.lat,
            lng=listing.lng,
            host_name=listing.host.name,
            street_address=listing.street_address,
            postal_code=listing.postal_code,
        ),
        guest=GuestMini.model_validate(booking.guest),
        review_rating=booking.review.rating if booking.review else None,
    )


def _same_request(booking: Booking, data: BookingIn) -> bool:
    return (
        booking.listing_id == data.listing_id
        and booking.check_in == data.check_in
        and booking.check_out == data.check_out
    )


def create(
    db: Session, guest: User, data: BookingIn, idempotency_key: str | None
) -> tuple[BookingOut, bool]:
    """Returns (booking, created). created is False when an earlier request with the same
    Idempotency-Key already made this booking (e.g. a double-clicked Reserve button)."""
    guest_id = guest.id

    if idempotency_key:
        existing = bookings_repo.by_idempotency_key(db, guest_id, idempotency_key)
        if existing:
            if not _same_request(existing, data):
                raise Conflict(
                    "IDEMPOTENCY_KEY_REUSED",
                    "This Idempotency-Key was already used for a different booking",
                )
            return to_out(bookings_repo.get(db, existing.id)), False

    listing = listing_service.get_listing_or_404(db, data.listing_id)
    if listing.host_id == guest_id:
        raise Forbidden("You can't book your own listing")
    stay = Stay(data.check_in, data.check_out, data.adults, data.children)
    listing_service.validate_stay(listing, stay, data.pets)

    # Take SQLite's write lock BEFORE checking for overlaps. A second request for the same
    # dates waits here until this transaction commits, then sees our booking and gets 409.
    begin_immediate(db)
    if idempotency_key:
        # Re-check inside the lock: a parallel duplicate may have just committed.
        existing = bookings_repo.by_idempotency_key(db, guest_id, idempotency_key)
        if existing and _same_request(existing, data):
            db.commit()
            return to_out(bookings_repo.get(db, existing.id)), False
    if bookings_repo.has_overlap(db, listing.id, data.check_in, data.check_out):
        db.rollback()
        raise Conflict("BOOKING_CONFLICT", "Those dates are no longer available")

    rules = taxes_repo.for_country(db, listing.country)
    quote = calculate_quote(listing_service.priced(listing), stay, rules)
    booking = Booking(
        listing_id=listing.id,
        guest_id=guest_id,
        check_in=data.check_in,
        check_out=data.check_out,
        adults=data.adults,
        children=data.children,
        infants=data.infants,
        pets=data.pets,
        nightly_price=quote.nightly_price,
        nights=quote.nights,
        cleaning_fee=quote.cleaning_fee,
        service_fee=quote.service_fee,
        tax_total=quote.tax_total,
        total=quote.total,
        status="confirmed",
        idempotency_key=idempotency_key,
        taxes=[
            BookingTax(name=t.name, amount_paise=t.amount, tax_rule_id=t.tax_rule_id)
            for t in quote.taxes
        ],
    )
    bookings_repo.add(db, booking)
    db.commit()
    return to_out(bookings_repo.get(db, booking.id)), True


def get_for_user(db: Session, user: User, booking_id: int) -> BookingOut:
    """The guest, or the host of the listing, can see a booking."""
    booking = bookings_repo.get(db, booking_id)
    if booking is None:
        raise NotFound("Booking")
    if user.id not in (booking.guest_id, booking.listing.host_id):
        raise NotFound("Booking")  # don't reveal that someone else's booking exists
    return to_out(booking)


def cancel(db: Session, user: User, booking_id: int) -> BookingOut:
    """The guest cancels before check-in; the dates become bookable again at once.
    Cancelling twice is harmless: the booking is returned unchanged."""
    booking = bookings_repo.get(db, booking_id)
    if booking is None or booking.guest_id != user.id:
        raise NotFound("Booking")
    if booking.status == "cancelled":
        return to_out(booking)
    if booking.check_in <= clock.today():
        raise Conflict("STAY_STARTED", "This stay has already started, so it can't be cancelled")
    booking.status = "cancelled"
    booking.cancelled_at = datetime.now(UTC).replace(tzinfo=None)
    db.commit()
    return to_out(booking)


def trips(db: Session, user: User) -> TripsOut:
    today = clock.today()
    out = TripsOut(upcoming=[], past=[], cancelled=[])
    for booking in bookings_repo.for_guest(db, user.id):
        item = to_out(booking)
        if booking.status == "cancelled":
            out.cancelled.append(item)
        elif booking.check_out > today:
            out.upcoming.append(item)
        else:
            out.past.append(item)
    out.past.reverse()  # most recent stay first
    return out


def host_reservations(db: Session, user: User) -> list[BookingOut]:
    return [to_out(b) for b in bookings_repo.for_host(db, user.id)]
