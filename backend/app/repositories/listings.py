"""Listing queries, including the search query (filters -> availability -> paginate)."""

from dataclasses import dataclass
from datetime import date

from sqlalchemy import Select, and_, exists, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models import Amenity, Booking, Category, Listing, Review, User
from app.models.reference import listing_amenities, listing_categories


@dataclass
class SearchFilters:
    location: str | None = None
    check_in: date | None = None
    check_out: date | None = None
    guests: int = 1
    pets: int = 0
    category: str | None = None
    place_type: str | None = None
    property_types: list[str] | None = None
    min_price: int | None = None
    max_price: int | None = None
    bedrooms: int | None = None
    amenities: list[str] | None = None


def destinations(db: Session) -> list[tuple[str, str, str, int, float, float]]:
    """Each city with listings, most listings first:
    (city, region, country, count, average lat, average lng)."""
    query = (
        select(
            Listing.city,
            Listing.region,
            Listing.country,
            func.count(),
            func.avg(Listing.lat),
            func.avg(Listing.lng),
        )
        .where(Listing.deleted_at.is_(None))
        .group_by(Listing.city, Listing.region, Listing.country)
        .order_by(func.count().desc(), Listing.city)
    )
    return [tuple(row) for row in db.execute(query).all()]


def active() -> Select:
    """Listings that are not soft-deleted."""
    return select(Listing).where(Listing.deleted_at.is_(None))


def overlapping_booking(check_in: date, check_out: date):
    """Half-open overlap: an existing stay [a, b) clashes with [check_in, check_out)
    when a < check_out and b > check_in. A checkout day can be the next check-in."""
    return and_(
        Booking.status == "confirmed",
        Booking.check_in < check_out,
        Booking.check_out > check_in,
    )


def _apply_filters(query: Select, f: SearchFilters) -> Select:
    if f.location:
        term = f"%{f.location.strip().lower()}%"
        query = query.where(
            or_(
                func.lower(Listing.city).like(term),
                func.lower(Listing.region).like(term),
                func.lower(Listing.country).like(term),
            )
        )
    query = query.where(Listing.max_guests >= f.guests)
    if f.pets > 0:
        query = query.where(Listing.pets_allowed.is_(True))
    if f.place_type:
        query = query.where(Listing.place_type == f.place_type)
    if f.property_types:
        query = query.where(Listing.property_type.in_(f.property_types))
    if f.min_price is not None:
        query = query.where(Listing.price_per_night >= f.min_price)
    if f.max_price is not None:
        query = query.where(Listing.price_per_night <= f.max_price)
    if f.bedrooms:
        query = query.where(Listing.bedrooms >= f.bedrooms)
    if f.category:
        query = query.where(
            exists()
            .where(listing_categories.c.listing_id == Listing.id)
            .where(listing_categories.c.category_id == Category.id)
            .where(Category.code == f.category)
        )
    for code in f.amenities or []:
        # Every requested amenity must be present.
        query = query.where(
            exists()
            .where(listing_amenities.c.listing_id == Listing.id)
            .where(listing_amenities.c.amenity_id == Amenity.id)
            .where(Amenity.code == code)
        )
    if f.check_in and f.check_out:
        # Availability: drop listings with any confirmed booking overlapping the dates.
        query = query.where(
            ~exists()
            .where(Booking.listing_id == Listing.id)
            .where(overlapping_booking(f.check_in, f.check_out))
        )
    return query


def search(db: Session, f: SearchFilters, page: int, page_size: int) -> tuple[list[Listing], int]:
    query = _apply_filters(active(), f)
    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
    items = db.scalars(
        query.options(selectinload(Listing.photos))
        .order_by(Listing.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return list(items), total


def get_active(db: Session, listing_id: int) -> Listing | None:
    return db.scalar(
        active()
        .where(Listing.id == listing_id)
        .options(
            selectinload(Listing.photos),
            selectinload(Listing.amenities),
            selectinload(Listing.categories),
            selectinload(Listing.host),
        )
    )


def get_any(db: Session, listing_id: int) -> Listing | None:
    """Including soft-deleted ones (trips and host history still show them)."""
    return db.get(Listing, listing_id)


def by_host(db: Session, host_id: int) -> list[Listing]:
    return list(
        db.scalars(
            active()
            .where(Listing.host_id == host_id)
            .options(selectinload(Listing.photos))
            .order_by(Listing.id.desc())
        ).all()
    )


def ratings(db: Session, listing_ids: list[int]) -> dict[int, tuple[float, int]]:
    """{listing_id: (average rating, review count)} computed from reviews (never stored)."""
    if not listing_ids:
        return {}
    rows = db.execute(
        select(Review.listing_id, func.avg(Review.rating), func.count(Review.id))
        .where(Review.listing_id.in_(listing_ids))
        .group_by(Review.listing_id)
    ).all()
    return {lid: (round(float(avg), 2), count) for lid, avg, count in rows}


def has_hosted(db: Session, user_id: int) -> bool:
    """True once the user has published any listing, even one they later deleted."""
    return bool(db.scalar(select(exists().where(Listing.host_id == user_id))))


def host_stats(db: Session, host_id: int) -> tuple[int, float | None, int]:
    """(active listing count, average rating across their listings, review count)."""
    listing_count = db.scalar(
        select(func.count()).select_from(active().where(Listing.host_id == host_id).subquery())
    )
    avg, count = db.execute(
        select(func.avg(Review.rating), func.count(Review.id))
        .join(Listing, Listing.id == Review.listing_id)
        .where(Listing.host_id == host_id)
    ).one()
    return listing_count or 0, (round(float(avg), 2) if avg is not None else None), count


def superhost_ids(db: Session, host_ids: set[int], min_rating: float, min_reviews: int) -> set[int]:
    """The hosts among host_ids whose reviews, across all their listings, meet the bar."""
    if not host_ids:
        return set()
    rows = db.execute(
        select(Listing.host_id)
        .join(Review, Review.listing_id == Listing.id)
        .where(Listing.host_id.in_(host_ids))
        .group_by(Listing.host_id)
        .having(func.avg(Review.rating) >= min_rating, func.count(Review.id) >= min_reviews)
    ).scalars()
    return set(rows)


def amenities_by_codes(db: Session, codes: list[str]) -> list[Amenity]:
    return list(db.scalars(select(Amenity).where(Amenity.code.in_(codes))).all())


def categories_by_codes(db: Session, codes: list[str]) -> list[Category]:
    return list(db.scalars(select(Category).where(Category.code.in_(codes))).all())


def all_amenities(db: Session) -> list[Amenity]:
    return list(db.scalars(select(Amenity).order_by(Amenity.group, Amenity.name)).all())


def all_categories(db: Session) -> list[Category]:
    return list(db.scalars(select(Category).order_by(Category.id)).all())


def add(db: Session, listing: Listing) -> Listing:
    db.add(listing)
    db.flush()
    return listing


def host_user(db: Session, host_id: int) -> User | None:
    return db.get(User, host_id)
