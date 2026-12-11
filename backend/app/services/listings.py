"""Listing rules: search, detail, quote, availability and host CRUD (incl. soft delete)."""

from datetime import UTC, date, datetime, timedelta

from sqlalchemy.orm import Session

from app.core import clock
from app.core.errors import BadRequest, Conflict, Forbidden, NotFound
from app.models import Listing, ListingPhoto, User
from app.repositories import bookings as bookings_repo
from app.repositories import listings as listings_repo
from app.repositories import taxes as taxes_repo
from app.schemas.listing import (
    AvailabilityOut,
    BookedRange,
    HostListingDetail,
    HostListingOut,
    HostSummary,
    ListingCard,
    ListingDetail,
    ListingIn,
    ListingUpdate,
    PhotoOut,
    QuoteOut,
    TaxLineOut,
)
from app.services.pricing import PricedListing, Quote, Stay, calculate_quote

MAX_NIGHTS = 30
GUEST_FAVOURITE_MIN_RATING = 4.9
GUEST_FAVOURITE_MIN_REVIEWS = 5
SUPERHOST_MIN_RATING = 4.8
SUPERHOST_MIN_REVIEWS = 10


# ---------- presentation helpers ----------


def to_card(
    listing: Listing, rating: tuple[float, int] | None, superhost: bool = False
) -> ListingCard:
    avg, count = rating if rating else (None, 0)
    return ListingCard(
        **{f: getattr(listing, f) for f in _CARD_FIELDS},
        rating=avg,
        review_count=count,
        is_guest_favourite=bool(
            avg is not None
            and avg >= GUEST_FAVOURITE_MIN_RATING
            and count >= GUEST_FAVOURITE_MIN_REVIEWS
        ),
        is_superhost=superhost,
        photos=[PhotoOut.model_validate(p) for p in listing.photos],
    )


_CARD_FIELDS = [
    "id",
    "title",
    "city",
    "region",
    "country",
    "place_type",
    "property_type",
    "price_per_night",
    "max_guests",
    "bedrooms",
    "beds",
    "bathrooms",
    "lat",
    "lng",
]


def cards(db: Session, listings: list[Listing]) -> list[ListingCard]:
    rating_map = listings_repo.ratings(db, [x.id for x in listings])
    superhosts = listings_repo.superhost_ids(
        db, {x.host_id for x in listings}, SUPERHOST_MIN_RATING, SUPERHOST_MIN_REVIEWS
    )
    return [to_card(x, rating_map.get(x.id), x.host_id in superhosts) for x in listings]


def host_summary(db: Session, host: User) -> HostSummary:
    listing_count, rating, review_count = listings_repo.host_stats(db, host.id)
    return HostSummary(
        id=host.id,
        name=host.name,
        avatar_url=host.avatar_url,
        joined_at=host.created_at,
        listing_count=listing_count,
        review_count=review_count,
        rating=rating,
        is_superhost=host.id
        in listings_repo.superhost_ids(db, {host.id}, SUPERHOST_MIN_RATING, SUPERHOST_MIN_REVIEWS),
    )


def priced(listing: Listing) -> PricedListing:
    return PricedListing(
        price_per_night=listing.price_per_night,
        cleaning_fee=listing.cleaning_fee,
        bedrooms=listing.bedrooms,
        property_type=listing.property_type,
        country=listing.country,
        region=listing.region,
        city=listing.city,
    )


def quote_out(quote: Quote) -> QuoteOut:
    return QuoteOut(
        nights=quote.nights,
        nightly_price=quote.nightly_price,
        nightly_subtotal=quote.nightly_subtotal,
        cleaning_fee=quote.cleaning_fee,
        service_fee=quote.service_fee,
        taxes=[TaxLineOut(name=t.name, amount=t.amount) for t in quote.taxes],
        tax_total=quote.tax_total,
        total=quote.total,
    )


# ---------- reads ----------


def validate_dates(check_in: date | None, check_out: date | None) -> None:
    if (check_in is None) != (check_out is None):
        raise BadRequest("INVALID_DATES", "Give both check-in and check-out dates")
    if check_in and check_out and check_out <= check_in:
        raise BadRequest("INVALID_DATES", "Check-out must be after check-in")


def search(
    db: Session,
    filters: listings_repo.SearchFilters,
    page: int,
    page_size: int,
    adults: int = 1,
    children: int = 0,
):
    validate_dates(filters.check_in, filters.check_out)
    items, total = listings_repo.search(db, filters, page, page_size)
    results = cards(db, items)
    if filters.check_in and filters.check_out:
        # Price each result for the searched stay, so the total shown already includes
        # cleaning, service fee and taxes ("Prices include all fees").
        stay = Stay(filters.check_in, filters.check_out, max(adults, 1), children)
        rules_by_country: dict[str, list] = {}
        for listing, card in zip(items, results, strict=True):
            if listing.country not in rules_by_country:
                rules_by_country[listing.country] = taxes_repo.for_country(db, listing.country)
            q = calculate_quote(priced(listing), stay, rules_by_country[listing.country])
            card.stay_total, card.stay_nights = q.total, q.nights
    return results, total


def get_listing_or_404(db: Session, listing_id: int) -> Listing:
    listing = listings_repo.get_active(db, listing_id)
    if listing is None:
        raise NotFound("Listing")
    return listing


def detail(db: Session, listing_id: int) -> ListingDetail:
    listing = get_listing_or_404(db, listing_id)
    card = cards(db, [listing])[0]
    return ListingDetail(
        **card.model_dump(),
        description=listing.description,
        cleaning_fee=listing.cleaning_fee,
        pets_allowed=listing.pets_allowed,
        created_at=listing.created_at,
        amenities=listing.amenities,
        categories=listing.categories,
        host=host_summary(db, listing.host),
    )


def availability(
    db: Session, listing_id: int, start: date | None, end: date | None
) -> AvailabilityOut:
    get_listing_or_404(db, listing_id)
    start = start or clock.today()
    end = end or start + timedelta(days=365)
    if end <= start:
        raise BadRequest("INVALID_DATES", "'to' must be after 'from'")
    booked = bookings_repo.booked_ranges(db, listing_id, start, end)
    return AvailabilityOut(
        listing_id=listing_id,
        booked=[BookedRange(check_in=b.check_in, check_out=b.check_out) for b in booked],
    )


def validate_stay(listing: Listing, stay: Stay, pets: int = 0) -> None:
    """Rules shared by /quote and booking creation."""
    validate_dates(stay.check_in, stay.check_out)
    if stay.check_in < clock.today():
        raise BadRequest("INVALID_DATES", "Check-in can't be in the past")
    if stay.nights > MAX_NIGHTS:
        raise BadRequest("TOO_MANY_NIGHTS", f"Stays can be at most {MAX_NIGHTS} nights")
    if stay.adults + stay.children > listing.max_guests:
        raise BadRequest(
            "TOO_MANY_GUESTS", f"This place allows at most {listing.max_guests} guests"
        )
    if pets > 0 and not listing.pets_allowed:
        raise BadRequest("PETS_NOT_ALLOWED", "This place doesn't allow pets")


def quote(db: Session, listing_id: int, stay: Stay) -> QuoteOut:
    listing = get_listing_or_404(db, listing_id)
    validate_stay(listing, stay)
    rules = taxes_repo.for_country(db, listing.country)
    return quote_out(calculate_quote(priced(listing), stay, rules))


# ---------- host CRUD ----------


def _owned(db: Session, listing_id: int, user: User) -> Listing:
    listing = get_listing_or_404(db, listing_id)
    if listing.host_id != user.id:
        raise Forbidden("Only the host can change this listing")
    return listing


def _set_relations(db: Session, listing: Listing, amenities, categories, photos) -> None:
    if amenities is not None:
        found = listings_repo.amenities_by_codes(db, amenities)
        missing = set(amenities) - {a.code for a in found}
        if missing:
            raise BadRequest("UNKNOWN_AMENITY", f"Unknown amenities: {', '.join(sorted(missing))}")
        listing.amenities = found
    if categories is not None:
        found = listings_repo.categories_by_codes(db, categories)
        missing = set(categories) - {c.code for c in found}
        if missing:
            raise BadRequest(
                "UNKNOWN_CATEGORY", f"Unknown categories: {', '.join(sorted(missing))}"
            )
        listing.categories = found
    if photos is not None:
        listing.photos.clear()
        db.flush()  # delete old rows first so positions can be reused
        listing.photos = [
            ListingPhoto(url=p.url, alt=p.alt or listing.title, position=i)
            for i, p in enumerate(photos)
        ]


def create(db: Session, user: User, data: ListingIn) -> ListingDetail:
    fields = data.model_dump(exclude={"photos", "amenities", "categories"})
    listing = Listing(host_id=user.id, **fields)
    _set_relations(db, listing, data.amenities, data.categories, data.photos)
    listings_repo.add(db, listing)
    db.commit()
    return detail(db, listing.id)


def update(db: Session, user: User, listing_id: int, data: ListingUpdate) -> ListingDetail:
    listing = _owned(db, listing_id, user)
    changes = data.model_dump(exclude_unset=True, exclude={"photos", "amenities", "categories"})
    for key, value in changes.items():
        if value is None:
            raise BadRequest("VALIDATION_ERROR", f"{key} can't be empty")
        setattr(listing, key, value)
    _set_relations(db, listing, data.amenities, data.categories, data.photos)
    db.commit()
    return detail(db, listing.id)


def delete(db: Session, user: User, listing_id: int) -> None:
    """Soft delete. Refused while guests still have upcoming confirmed stays."""
    listing = _owned(db, listing_id, user)
    if bookings_repo.has_upcoming(db, listing.id, clock.today()):
        raise Conflict(
            "LISTING_HAS_UPCOMING_BOOKINGS",
            "This listing has upcoming reservations, so it can't be deleted yet",
        )
    listing.deleted_at = datetime.now(UTC).replace(tzinfo=None)
    db.commit()


def host_detail(db: Session, user: User, listing_id: int) -> HostListingDetail:
    """The host's own view of a listing, with the private address. Other users get 404."""
    listing = get_listing_or_404(db, listing_id)
    if listing.host_id != user.id:
        raise NotFound("Listing")
    return HostListingDetail(
        **detail(db, listing_id).model_dump(),
        street_address=listing.street_address,
        postal_code=listing.postal_code,
    )


def host_listings(db: Session, user: User) -> list[HostListingOut]:
    listings = listings_repo.by_host(db, user.id)
    today = clock.today()
    upcoming = {}
    for booking in bookings_repo.for_host(db, user.id):
        if booking.status == "confirmed" and booking.check_out > today:
            upcoming[booking.listing_id] = upcoming.get(booking.listing_id, 0) + 1
    return [
        HostListingOut(**card.model_dump(), upcoming_bookings=upcoming.get(card.id, 0))
        for card in cards(db, listings)
    ]
