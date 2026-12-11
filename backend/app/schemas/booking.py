from datetime import date, datetime

from pydantic import BaseModel, Field

from app.schemas.common import ApiModel
from app.schemas.listing import TaxLineOut


class BookingIn(BaseModel):
    listing_id: int
    check_in: date
    check_out: date
    adults: int = Field(ge=1, le=16)
    children: int = Field(default=0, ge=0, le=15)
    infants: int = Field(default=0, ge=0, le=5)
    pets: int = Field(default=0, ge=0, le=5)


class ListingMini(BaseModel):
    id: int
    title: str
    city: str
    region: str
    country: str
    property_type: str
    place_type: str
    photo_url: str | None
    is_deleted: bool
    lat: float
    lng: float
    host_name: str
    # The exact address: bookings are only shown to their guest and the listing's host.
    street_address: str | None = None
    postal_code: str | None = None


class GuestMini(ApiModel):
    id: int
    name: str


class BookingOut(BaseModel):
    id: int
    status: str
    check_in: date
    check_out: date
    nights: int
    adults: int
    children: int
    infants: int
    pets: int
    nightly_price: int
    cleaning_fee: int
    service_fee: int
    taxes: list[TaxLineOut]
    tax_total: int
    total: int
    currency: str = "INR"
    created_at: datetime
    listing: ListingMini
    guest: GuestMini
    review_rating: int | None = None  # the guest's rating once they have reviewed the stay


class TripsOut(BaseModel):
    upcoming: list[BookingOut]
    past: list[BookingOut]
    cancelled: list[BookingOut]


class ReviewIn(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str = Field(min_length=10, max_length=2000)
