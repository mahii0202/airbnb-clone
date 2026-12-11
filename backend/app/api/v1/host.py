from fastapi import APIRouter

from app.api.deps import DB, CurrentUser
from app.schemas.booking import BookingOut
from app.schemas.listing import HostListingDetail, HostListingOut
from app.services import bookings as booking_service
from app.services import listings as listing_service

router = APIRouter(prefix="/host", tags=["host"])


@router.get("/listings", response_model=list[HostListingOut])
def my_listings(db: DB, user: CurrentUser):
    return listing_service.host_listings(db, user)


@router.get("/listings/{listing_id}", response_model=HostListingDetail)
def my_listing(listing_id: int, db: DB, user: CurrentUser):
    """One of my listings, including its private street address (for the editor)."""
    return listing_service.host_detail(db, user, listing_id)


@router.get("/reservations", response_model=list[BookingOut])
def my_reservations(db: DB, user: CurrentUser):
    """Bookings other guests made on my listings."""
    return booking_service.host_reservations(db, user)
