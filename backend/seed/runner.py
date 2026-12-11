"""Seed the demo database. Runs only when the database is empty.

Rows are written directly with the ORM, not through the booking service: the service
rejects past dates, but the demo needs completed past stays (for reviews). Prices are
still computed with the same pricing function the API uses, and the run ends by
asserting that no listing has overlapping confirmed bookings.

Deterministic: a fixed random seed, with dates relative to "today".
"""

import json
import random
from datetime import UTC, datetime, timedelta
from pathlib import Path

from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.core import clock
from app.core.security import hash_password
from app.models import (
    Amenity,
    Booking,
    BookingTax,
    Category,
    Listing,
    ListingPhoto,
    Review,
    TaxRule,
    User,
    WishlistItem,
)
from app.services.pricing import PricedListing, Stay, calculate_quote
from seed.listings_data import DESTINATIONS, LISTINGS
from seed.reference import AMENITIES, CATEGORIES, TAX_RULES

SEED = 20261211
PHOTO_MANIFEST = Path(__file__).parent / "photos.json"
PLACEHOLDER_PHOTO = "/seed/placeholder.svg"
DEMO_PASSWORD = "demo1234"
BASE_AMENITIES = ("wifi", "hot_water", "smoke_alarm", "first_aid", "fire_extinguisher")

# name, email, joined (years ago); the first of each list is the demo account.
HOSTS = [
    ("Rohan Kapoor", "host@demo.com", 4),
    ("Ananya Rao", "ananya.rao@example.com", 7),
    ("Kabir Mehta", "kabir.mehta@example.com", 5),
    ("Meera Pillai", "meera.pillai@example.com", 9),
    ("Arjun Singh", "arjun.singh@example.com", 3),
    ("Elena Costa", "elena.costa@example.com", 6),
]
GUESTS = [
    ("Priya Sharma", "guest@demo.com", 2),
    ("Vikram Nair", "vikram.nair@example.com", 3),
    ("Sara Thomas", "sara.thomas@example.com", 1),
    ("Daniel Kim", "daniel.kim@example.com", 4),
    ("Aisha Khan", "aisha.khan@example.com", 2),
    ("Lucas Martin", "lucas.martin@example.com", 5),
]

REVIEW_OPENERS = [
    "Exactly like the photos.",
    "We loved every minute here.",
    "A really special stay.",
    "Comfortable, clean and well located.",
    "Better than we expected.",
    "Such a peaceful place.",
]
REVIEW_MIDDLES = [
    "{host} was quick to reply and gave us great tips for {city}.",
    "The beds were comfortable and the place was spotless.",
    "Check-in was easy and everything we needed was there.",
    "The views alone are worth the trip.",
    "It was a perfect base for exploring {city}.",
    "The kitchen was well stocked, so we cooked most evenings.",
]
REVIEW_CLOSERS = [
    "Would happily come back.",
    "Highly recommended.",
    "Thank you for having us!",
    "Can't wait to return.",
    "Ideal for a slow weekend.",
    "",
]
WEAKER_REVIEWS = [
    "Lovely spot, though the hot water took a while in the mornings.",
    "Good value. A bit of street noise at night, but the location made up for it.",
    "Nice place overall; the wifi was patchy during our stay.",
]


def _description(spec, dest) -> str:
    bedrooms = (
        "studio"
        if spec.bedrooms == 0
        else (f"{spec.bedrooms} bedroom{'s' if spec.bedrooms > 1 else ''}")
    )
    return (
        f"{spec.hook}\n\n{dest.blurb}\n\n"
        f"The space: {bedrooms}, {spec.beds} bed{'s' if spec.beds > 1 else ''} and "
        f"{spec.baths} bathroom{'s' if spec.baths > 1 else ''}, sleeping up to {spec.guests} "
        f"guest{'s' if spec.guests > 1 else ''}.\n\n"
        "Guest access: the whole space is yours"
        + (" except the host's family rooms." if spec.place_type == "private_room" else ".")
    )


def _photos(manifest: dict, index: int, title: str) -> list[ListingPhoto]:
    entries = manifest.get(str(index))
    if not entries:
        return [ListingPhoto(url=PLACEHOLDER_PHOTO, position=0, alt=title)]
    return [
        ListingPhoto(
            url=e["url"],
            position=i,
            alt=e.get("alt") or title,
            credit_name=e.get("author"),
            credit_url=e.get("author_url"),
        )
        for i, e in enumerate(entries)
    ]


def _make_users(db: Session, now: datetime) -> tuple[list[User], list[User]]:
    password_hash = hash_password(DEMO_PASSWORD)  # hashed once; bcrypt is deliberately slow

    def make(rows):
        users = [
            User(
                name=name,
                email=email,
                password_hash=password_hash,
                created_at=now - timedelta(days=365 * years + 40),
            )
            for name, email, years in rows
        ]
        db.add_all(users)
        return users

    hosts, guests = make(HOSTS), make(GUESTS)
    db.flush()
    return hosts, guests


def _listing_from_spec(spec, host, lat, lng, photos, amenities, categories, **extra) -> Listing:
    """Build a listing row from seed data; extra carries optional columns (the address)."""
    dest = DESTINATIONS[spec.dest]
    amenity_codes = set(BASE_AMENITIES) | set(dest.amenities) | set(spec.amenities)
    if spec.pets:
        amenity_codes.add("pets_allowed")
    else:
        amenity_codes.discard("pets_allowed")
    return Listing(
        host_id=host.id,
        title=spec.title,
        description=_description(spec, dest),
        place_type=spec.place_type,
        property_type=spec.property_type,
        max_guests=spec.guests,
        bedrooms=spec.bedrooms,
        beds=spec.beds,
        bathrooms=spec.baths,
        pets_allowed=spec.pets,
        price_per_night=spec.price * 100,
        cleaning_fee=spec.cleaning * 100,
        city=spec.city or dest.city,
        region=dest.region,
        country=dest.country,
        lat=lat,
        lng=lng,
        photos=photos,
        amenities=[amenities[c] for c in sorted(amenity_codes)],
        categories=[categories[c] for c in dict.fromkeys(dest.categories + spec.categories)],
        **extra,
    )


def _make_listings(db: Session, hosts: list[User], rng: random.Random) -> list[Listing]:
    amenities = {a.code: a for a in db.scalars(select(Amenity))}
    categories = {c.code: c for c in db.scalars(select(Category))}
    manifest = json.loads(PHOTO_MANIFEST.read_text("utf-8")) if PHOTO_MANIFEST.exists() else {}

    listings = []
    for index, spec in enumerate(LISTINGS, start=1):
        dest = DESTINATIONS[spec.dest]
        # Demo host gets every 7th listing so their dashboard has a spread of places.
        host = hosts[0] if index % 7 == 1 else hosts[1 + index % (len(hosts) - 1)]
        lat = spec.lat if spec.lat is not None else dest.lat
        lng = spec.lng if spec.lng is not None else dest.lng
        # City-level coordinates plus a small offset: never a real address.
        lat = round(lat + rng.uniform(-0.02, 0.02), 5)
        lng = round(lng + rng.uniform(-0.02, 0.02), 5)
        listings.append(
            _listing_from_spec(
                spec, host, lat, lng, _photos(manifest, index, spec.title), amenities, categories
            )
        )
    db.add_all(listings)
    db.flush()
    return listings


def _book(listing, guest, check_in, nights, adults, children, rules, created_at) -> Booking:
    stay = Stay(check_in, check_in + timedelta(days=nights), adults, children)
    priced = PricedListing(
        listing.price_per_night,
        listing.cleaning_fee,
        listing.bedrooms,
        listing.property_type,
        listing.country,
        listing.region,
        listing.city,
    )
    quote = calculate_quote(priced, stay, rules)
    return Booking(
        listing_id=listing.id,
        guest_id=guest.id,
        check_in=stay.check_in,
        check_out=stay.check_out,
        adults=adults,
        children=children,
        nightly_price=quote.nightly_price,
        nights=quote.nights,
        cleaning_fee=quote.cleaning_fee,
        service_fee=quote.service_fee,
        tax_total=quote.tax_total,
        total=quote.total,
        status="confirmed",
        created_at=created_at,
        taxes=[
            BookingTax(name=t.name, amount_paise=t.amount, tax_rule_id=t.tax_rule_id)
            for t in quote.taxes
        ],
    )


def _guest_party(rng: random.Random, max_guests: int) -> tuple[int, int]:
    total = rng.randint(1, max_guests)
    children = rng.randint(0, total - 1) if total > 2 and rng.random() < 0.3 else 0
    return total - children, children


def _review_text(rng: random.Random, rating: int, host: str, city: str) -> str:
    if rating <= 3:
        return rng.choice(WEAKER_REVIEWS)
    parts = [
        rng.choice(REVIEW_OPENERS),
        rng.choice(REVIEW_MIDDLES).format(host=host.split()[0], city=city),
        rng.choice(REVIEW_CLOSERS),
    ]
    return " ".join(p for p in parts if p)


def _make_bookings_and_reviews(
    db,
    listings,
    hosts,
    guests,
    rules,
    rng,
    today,
    now,
    excellent_hosts=frozenset(),
    demo_stays=True,
):
    """Past stays (most reviewed) and upcoming stays for each listing.

    Listings of excellent_hosts always get excellent ratings (their hosts are Superhosts).
    demo_stays gives the demo guest a past stay on every 12th listing.
    """
    demo_guest = guests[0]
    host_by_id = {h.id: h for h in hosts}
    by_country = {}
    for rule in rules:
        by_country.setdefault(rule.country, []).append(rule)

    for listing in listings:
        country_rules = by_country.get(listing.country, [])
        host = host_by_id[listing.host_id]
        # Some listings are consistently excellent (they become "Guest favourites").
        excellent = rng.random() < 0.4 or listing.host_id in excellent_hosts
        weights = [0, 0, 0, 1, 24] if excellent else [1, 2, 6, 30, 40]

        # Past stays: walk backwards from about 10 days ago.
        cursor = today - timedelta(days=rng.randint(8, 20))
        for stay_number in range(rng.randint(5, 9)):
            nights = rng.randint(2, 5)
            check_out = cursor
            check_in = check_out - timedelta(days=nights)
            # The demo guest gets a few past stays (on every 12th listing), not dozens.
            is_demo_stay = demo_stays and stay_number == 0 and listing.id % 12 == 0
            guest = demo_guest if is_demo_stay else rng.choice(guests[1:])
            adults, children = _guest_party(rng, listing.max_guests)
            booking = _book(
                listing,
                guest,
                check_in,
                nights,
                adults,
                children,
                country_rules,
                created_at=datetime.combine(check_in, datetime.min.time())
                - timedelta(days=rng.randint(10, 60)),
            )
            db.add(booking)
            db.flush()
            if rng.random() < 0.85:
                rating = rng.choices([1, 2, 3, 4, 5], weights=weights)[0]
                db.add(
                    Review(
                        booking_id=booking.id,
                        listing_id=listing.id,
                        author_id=guest.id,
                        rating=rating,
                        comment=_review_text(rng, rating, host.name, listing.city),
                        created_at=datetime.combine(check_out, datetime.min.time())
                        + timedelta(days=rng.randint(1, 5), hours=rng.randint(8, 20)),
                    )
                )
            cursor = check_in - timedelta(days=rng.randint(3, 35))

        # Upcoming stays: these block dates on the calendar.
        cursor = today + timedelta(days=rng.randint(3, 15))
        for _ in range(rng.randint(1, 3)):
            nights = rng.randint(2, 6)
            guest = rng.choice(guests[1:])
            adults, children = _guest_party(rng, listing.max_guests)
            db.add(
                _book(
                    listing,
                    guest,
                    cursor,
                    nights,
                    adults,
                    children,
                    country_rules,
                    created_at=now - timedelta(days=rng.randint(1, 30)),
                )
            )
            cursor = cursor + timedelta(days=nights + rng.randint(4, 25))

    db.flush()


def _assert_no_overlaps(db: Session) -> None:
    clashes = db.execute(
        text(
            "SELECT a.id, b.id FROM bookings a JOIN bookings b "
            "ON a.listing_id = b.listing_id AND a.id < b.id "
            "AND a.status = 'confirmed' AND b.status = 'confirmed' "
            "AND a.check_in < b.check_out AND a.check_out > b.check_in"
        )
    ).all()
    assert not clashes, f"Seed created overlapping bookings: {clashes}"


def seed(db: Session) -> None:
    rng = random.Random(SEED)
    today = clock.today()
    now = datetime.now(UTC).replace(tzinfo=None)

    db.add_all(Amenity(code=c, name=n, icon=i, group=g) for c, n, i, g in AMENITIES)
    db.add_all(Category(code=c, name=n, icon=i) for c, n, i in CATEGORIES)
    db.add_all(TaxRule(**rule) for rule in TAX_RULES)
    db.flush()

    hosts, guests = _make_users(db, now)
    listings = _make_listings(db, hosts, rng)
    rules = list(db.scalars(select(TaxRule).order_by(TaxRule.id)))
    _make_bookings_and_reviews(db, listings, hosts, guests, rules, rng, today, now)
    by_country = {}
    for rule in rules:
        by_country.setdefault(rule.country, []).append(rule)
    # Demo guest: two upcoming trips well after the generated ones, so no overlaps.
    for offset, listing in ((80, listings[1]), (110, listings[57])):
        db.add(
            _book(
                listing,
                guests[0],
                today + timedelta(days=offset),
                3,
                2,
                0,
                by_country.get(listing.country, []),
                created_at=now - timedelta(days=2),
            )
        )
    db.flush()

    from seed.more_listings import add_extra_listings  # imports this module, so import late

    add_extra_listings(db)
    from seed.superhosts import apply_superhosts  # imports this module, so import late

    apply_superhosts(db)

    # Demo guest's wishlist.
    saved = (0, 9, 18, 35, 52)
    db.add_all(WishlistItem(user_id=guests[0].id, listing_id=listings[i].id) for i in saved)
    _assert_no_overlaps(db)
    db.commit()


def seed_if_empty(db: Session) -> bool:
    if db.scalar(select(func.count(User.id))):
        return False
    seed(db)
    return True


if __name__ == "__main__":
    from app.core.config import get_settings
    from app.core.db import SessionLocal
    from app.main import run_migrations

    run_migrations(get_settings().database_url)
    with SessionLocal() as session:
        print("seeded" if seed_if_empty(session) else "database not empty; nothing to do")
