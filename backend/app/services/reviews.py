"""Guests review a stay once it is over: one review per confirmed, finished booking."""

from sqlalchemy.orm import Session

from app.core import clock
from app.core.errors import Conflict, NotFound
from app.models import Review, User
from app.repositories import bookings as bookings_repo
from app.schemas.booking import ReviewIn


def create(db: Session, user: User, booking_id: int, data: ReviewIn) -> Review:
    booking = bookings_repo.get(db, booking_id)
    if booking is None or booking.guest_id != user.id:
        raise NotFound("Booking")  # only the guest who stayed can review
    if booking.status != "confirmed":
        raise Conflict("BOOKING_CANCELLED", "Cancelled stays can't be reviewed")
    if booking.check_out > clock.today():
        raise Conflict("STAY_NOT_FINISHED", "You can review this stay after checkout")
    if booking.review is not None:
        raise Conflict("ALREADY_REVIEWED", "You have already reviewed this stay")
    review = Review(
        booking_id=booking.id,
        listing_id=booking.listing_id,
        author_id=user.id,
        rating=data.rating,
        comment=data.comment.strip(),
    )
    db.add(review)
    db.commit()
    db.refresh(review)
    return review
