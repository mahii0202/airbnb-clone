from datetime import date
from typing import Annotated

from fastapi import APIRouter, Query, Response, status

from app.api.deps import DB, CurrentUser
from app.repositories import reviews as reviews_repo
from app.repositories.listings import SearchFilters
from app.schemas.common import Page
from app.schemas.listing import (
    AvailabilityOut,
    ListingCard,
    ListingDetail,
    ListingIn,
    ListingUpdate,
    PlaceType,
    QuoteOut,
    ReviewOut,
)
from app.services import listings as listing_service
from app.services.pricing import Stay

router = APIRouter(prefix="/listings", tags=["listings"])


@router.get("", response_model=Page[ListingCard])
def search_listings(
    db: DB,
    location: str | None = None,
    check_in: date | None = None,
    check_out: date | None = None,
    adults: Annotated[int, Query(ge=0, le=16)] = 1,
    children: Annotated[int, Query(ge=0, le=15)] = 0,
    pets: Annotated[int, Query(ge=0, le=5)] = 0,
    category: str | None = None,
    place_type: PlaceType | None = None,
    property_type: Annotated[list[str] | None, Query()] = None,
    min_price: Annotated[int | None, Query(ge=0, description="paise")] = None,
    max_price: Annotated[int | None, Query(ge=0, description="paise")] = None,
    bedrooms: Annotated[int | None, Query(ge=0, le=20)] = None,
    amenities: Annotated[list[str] | None, Query()] = None,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=50)] = 20,
):
    """Search. With check_in + check_out, listings booked on any of those nights are hidden.
    All prices are integer paise."""
    filters = SearchFilters(
        location=location,
        check_in=check_in,
        check_out=check_out,
        guests=max(adults + children, 1),
        pets=pets,
        category=category,
        place_type=place_type,
        property_types=property_type,
        min_price=min_price,
        max_price=max_price,
        bedrooms=bedrooms,
        amenities=amenities,
    )
    items, total = listing_service.search(db, filters, page, page_size, adults, children)
    return Page[ListingCard](items=items, total=total, page=page, page_size=page_size)


@router.get("/{listing_id}", response_model=ListingDetail)
def get_listing(listing_id: int, db: DB):
    return listing_service.detail(db, listing_id)


@router.get("/{listing_id}/availability", response_model=AvailabilityOut)
def get_availability(
    listing_id: int,
    db: DB,
    from_: Annotated[date | None, Query(alias="from")] = None,
    to: date | None = None,
):
    """Booked date ranges (half-open: the check_out day itself is free to book)."""
    return listing_service.availability(db, listing_id, from_, to)


@router.get("/{listing_id}/quote", response_model=QuoteOut)
def get_quote(
    listing_id: int,
    db: DB,
    check_in: date,
    check_out: date,
    adults: Annotated[int, Query(ge=1, le=16)] = 1,
    children: Annotated[int, Query(ge=0, le=15)] = 0,
):
    return listing_service.quote(db, listing_id, Stay(check_in, check_out, adults, children))


@router.get("/{listing_id}/reviews", response_model=Page[ReviewOut])
def get_reviews(
    listing_id: int,
    db: DB,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=50)] = 10,
):
    listing_service.get_listing_or_404(db, listing_id)
    items, total = reviews_repo.for_listing(db, listing_id, page, page_size)
    return Page[ReviewOut](
        items=[ReviewOut.model_validate(r) for r in items],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.post("", response_model=ListingDetail, status_code=status.HTTP_201_CREATED)
def create_listing(data: ListingIn, db: DB, user: CurrentUser):
    """Any logged-in user can become a host by publishing a listing."""
    return listing_service.create(db, user, data)


@router.patch("/{listing_id}", response_model=ListingDetail)
def update_listing(listing_id: int, data: ListingUpdate, db: DB, user: CurrentUser):
    return listing_service.update(db, user, listing_id, data)


@router.delete("/{listing_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_listing(listing_id: int, db: DB, user: CurrentUser):
    listing_service.delete(db, user, listing_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
