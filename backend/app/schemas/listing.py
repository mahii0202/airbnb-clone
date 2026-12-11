from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.common import ApiModel

PlaceType = Literal["entire_home", "private_room", "shared_room"]


class PhotoOut(ApiModel):
    url: str
    alt: str
    position: int
    credit_name: str | None
    credit_url: str | None


class AmenityOut(ApiModel):
    code: str
    name: str
    icon: str
    group: str


class CategoryOut(ApiModel):
    code: str
    name: str
    icon: str


class ListingCard(ApiModel):
    """What a search result card needs. Prices are integer paise."""

    id: int
    title: str
    city: str
    region: str
    country: str
    place_type: str
    property_type: str
    price_per_night: int
    max_guests: int
    bedrooms: int
    beds: int
    bathrooms: int
    lat: float
    lng: float
    rating: float | None
    review_count: int
    is_guest_favourite: bool
    is_superhost: bool = False  # the listing's host is a Superhost
    photos: list[PhotoOut]
    # Set only when the search had dates: the full price of that stay (fees and taxes included)
    # in paise, so cards can show "₹X for N nights" the way Airbnb does.
    stay_total: int | None = None
    stay_nights: int | None = None


class DestinationOut(BaseModel):
    city: str
    region: str
    country: str
    listing_count: int
    lat: float  # centre of the city's listings, to start maps in the right place
    lng: float


class HostSummary(BaseModel):
    id: int
    name: str
    avatar_url: str | None
    joined_at: datetime
    listing_count: int
    review_count: int
    rating: float | None
    is_superhost: bool


class ListingDetail(ListingCard):
    description: str
    cleaning_fee: int
    pets_allowed: bool
    created_at: datetime
    amenities: list[AmenityOut]
    categories: list[CategoryOut]
    host: HostSummary


class PhotoIn(BaseModel):
    url: str = Field(min_length=1, max_length=500)
    alt: str = Field(default="", max_length=200)


class ListingIn(BaseModel):
    title: str = Field(min_length=5, max_length=120)
    description: str = Field(min_length=20, max_length=5000)
    place_type: PlaceType
    property_type: str = Field(min_length=2, max_length=30)
    max_guests: int = Field(ge=1, le=16)
    bedrooms: int = Field(ge=0, le=20)
    beds: int = Field(ge=1, le=30)
    bathrooms: int = Field(ge=0, le=20)
    pets_allowed: bool = False
    price_per_night: int = Field(ge=100, le=100_000_000, description="paise")
    cleaning_fee: int = Field(default=0, ge=0, le=10_000_000, description="paise")
    city: str = Field(min_length=1, max_length=100)
    region: str = Field(min_length=1, max_length=100)
    country: str = Field(min_length=1, max_length=100)
    street_address: str = Field(min_length=3, max_length=200)
    postal_code: str = Field(min_length=3, max_length=12, pattern=r"^[A-Za-z0-9][A-Za-z0-9 -]*$")
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)
    photos: list[PhotoIn] = Field(min_length=1, max_length=20)
    amenities: list[str] = Field(default_factory=list)
    categories: list[str] = Field(default_factory=list)


class ListingUpdate(BaseModel):
    """PATCH: only the fields sent are changed. Sending photos replaces the whole list."""

    title: str | None = Field(default=None, min_length=5, max_length=120)
    description: str | None = Field(default=None, min_length=20, max_length=5000)
    place_type: PlaceType | None = None
    property_type: str | None = Field(default=None, min_length=2, max_length=30)
    max_guests: int | None = Field(default=None, ge=1, le=16)
    bedrooms: int | None = Field(default=None, ge=0, le=20)
    beds: int | None = Field(default=None, ge=1, le=30)
    bathrooms: int | None = Field(default=None, ge=0, le=20)
    pets_allowed: bool | None = None
    price_per_night: int | None = Field(default=None, ge=100, le=100_000_000)
    cleaning_fee: int | None = Field(default=None, ge=0, le=10_000_000)
    city: str | None = Field(default=None, min_length=1, max_length=100)
    region: str | None = Field(default=None, min_length=1, max_length=100)
    country: str | None = Field(default=None, min_length=1, max_length=100)
    street_address: str | None = Field(default=None, min_length=3, max_length=200)
    postal_code: str | None = Field(
        default=None, min_length=3, max_length=12, pattern=r"^[A-Za-z0-9][A-Za-z0-9 -]*$"
    )
    lat: float | None = Field(default=None, ge=-90, le=90)
    lng: float | None = Field(default=None, ge=-180, le=180)
    photos: list[PhotoIn] | None = Field(default=None, min_length=1, max_length=20)
    amenities: list[str] | None = None
    categories: list[str] | None = None


class BookedRange(BaseModel):
    check_in: date
    check_out: date


class AvailabilityOut(BaseModel):
    listing_id: int
    booked: list[BookedRange]


class TaxLineOut(BaseModel):
    name: str
    amount: int


class QuoteOut(BaseModel):
    currency: str = "INR"
    nights: int
    nightly_price: int
    nightly_subtotal: int
    cleaning_fee: int
    service_fee: int
    taxes: list[TaxLineOut]
    tax_total: int
    total: int


class ReviewAuthor(ApiModel):
    id: int
    name: str
    avatar_url: str | None


class ReviewOut(ApiModel):
    id: int
    rating: int
    comment: str
    created_at: datetime
    author: ReviewAuthor


class HostListingDetail(ListingDetail):
    """What the host's editor loads: the public details plus the private address."""

    street_address: str | None
    postal_code: str | None


class HostListingOut(ListingCard):
    upcoming_bookings: int
