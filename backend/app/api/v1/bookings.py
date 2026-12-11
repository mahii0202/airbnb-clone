from typing import Annotated

from fastapi import APIRouter, Header, Response, status

from app.api.deps import DB, CurrentUser
from app.schemas.booking import BookingIn, BookingOut, ReviewIn, TripsOut
from app.schemas.listing import ReviewOut
from app.services import bookings as booking_service
from app.services import reviews as review_service

router = APIRouter(tags=["bookings"])


@router.post("/bookings", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def create_booking(
    data: BookingIn,
    db: DB,
    user: CurrentUser,
    response: Response,
    idempotency_key: Annotated[str | None, Header(max_length=100)] = None,
):
    """Create a booking. Send an Idempotency-Key header (one UUID per checkout page);
    repeating the request with the same key returns the first booking (200) instead of
    creating a second one. Overlapping dates -> 409 BOOKING_CONFLICT."""
    booking, created = booking_service.create(db, user, data, idempotency_key)
    if not created:
        response.status_code = status.HTTP_200_OK
    return booking


@router.get("/bookings/{booking_id}", response_model=BookingOut)
def get_booking(booking_id: int, db: DB, user: CurrentUser):
    return booking_service.get_for_user(db, user, booking_id)


@router.post("/bookings/{booking_id}/cancel", response_model=BookingOut)
def cancel_booking(booking_id: int, db: DB, user: CurrentUser):
    """The guest cancels an upcoming stay (409 STAY_STARTED from check-in day on).
    The dates are released immediately. Repeating the call returns the cancelled booking."""
    return booking_service.cancel(db, user, booking_id)


@router.post(
    "/bookings/{booking_id}/review", response_model=ReviewOut, status_code=status.HTTP_201_CREATED
)
def review_booking(booking_id: int, data: ReviewIn, db: DB, user: CurrentUser):
    """The guest reviews a finished stay, once. 409 if the stay is cancelled, not over yet,
    or already reviewed."""
    return review_service.create(db, user, booking_id, data)


@router.get("/me/trips", response_model=TripsOut)
def my_trips(db: DB, user: CurrentUser):
    return booking_service.trips(db, user)
