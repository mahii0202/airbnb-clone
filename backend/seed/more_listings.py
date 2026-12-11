"""Add the extra seed listings (more_listings_data.py) with their hosts, bookings and reviews.

A fresh seed calls this from runner.seed(). For a database seeded before the extras
existed, run it on its own:

    python -m seed.more_listings

Listings are matched by title, so it only adds what is missing and is safe to run twice.
Only listings whose photos are already in photos.json are added, so none appear with
a blank placeholder; run it again after scripts/fetch_seed_photos.py has chosen the rest.
Host edits, real users' bookings and the first 70 listings are never touched.
"""

import json
import random
from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core import clock
from app.core.security import hash_password
from app.models import Amenity, Category, Listing, TaxRule, User
from seed.listings_data import LISTINGS
from seed.more_listings_data import EXTRA_HOSTS, EXTRA_LISTINGS, SEED
from seed.runner import (
    DEMO_PASSWORD,
    GUESTS,
    HOSTS,
    PHOTO_MANIFEST,
    _assert_no_overlaps,
    _listing_from_spec,
    _make_bookings_and_reviews,
    _photos,
)
from seed.superhosts import SUPERHOST_EMAILS

# Photo manifest keys continue after the first 70 listings.
FIRST_INDEX = len(LISTINGS) + 1


def _users(db: Session, rows, now: datetime) -> list[User]:
    """The users for these seed rows, creating any that are missing."""
    by_email = {
        u.email: u for u in db.scalars(select(User).where(User.email.in_([r[1] for r in rows])))
    }
    missing = [r for r in rows if r[1] not in by_email]
    if missing:
        password_hash = hash_password(DEMO_PASSWORD)
        for name, email, years in missing:
            user = User(
                name=name,
                email=email,
                password_hash=password_hash,
                created_at=now - timedelta(days=365 * years + 40),
            )
            db.add(user)
            by_email[email] = user
        db.flush()
    return [by_email[email] for _, email, _ in rows]


def add_extra_listings(db: Session) -> int:
    """Create the extra listings that don't exist yet; returns how many were added."""
    existing = set(db.scalars(select(Listing.title)))
    manifest = json.loads(PHOTO_MANIFEST.read_text("utf-8")) if PHOTO_MANIFEST.exists() else {}
    todo = [
        (index, extra)
        for index, extra in enumerate(EXTRA_LISTINGS, start=FIRST_INDEX)
        if extra.spec.title not in existing and str(index) in manifest
    ]
    if not todo:
        return 0

    rng = random.Random(SEED)
    now = datetime.now(UTC).replace(tzinfo=None)
    original_hosts = _users(db, HOSTS, now)
    extra_hosts = _users(db, EXTRA_HOSTS, now)
    guests = _users(db, GUESTS, now)
    hosts = original_hosts + extra_hosts
    amenities = {a.code: a for a in db.scalars(select(Amenity))}
    categories = {c.code: c for c in db.scalars(select(Category))}

    listings = []
    for index, extra in todo:
        spec = extra.spec
        # Three in four go to the new hosts; the rest spread over the original six.
        n = index - FIRST_INDEX
        host = (
            original_hosts[n // 4 % len(original_hosts)]
            if n % 4 == 0
            else extra_hosts[n % len(extra_hosts)]
        )
        listings.append(
            _listing_from_spec(
                spec,
                host,
                spec.lat,
                spec.lng,
                _photos(manifest, index, spec.title),
                amenities,
                categories,
                street_address=extra.street_address,
                postal_code=extra.postal_code,
            )
        )
    db.add_all(listings)
    db.flush()

    rules = list(db.scalars(select(TaxRule).order_by(TaxRule.id)))
    superhosts = {h.id for h in hosts if h.email in SUPERHOST_EMAILS}
    _make_bookings_and_reviews(
        db,
        listings,
        hosts,
        guests,
        rules,
        rng,
        clock.today(),
        now,
        excellent_hosts=superhosts,
        demo_stays=False,
    )
    _assert_no_overlaps(db)
    return len(listings)


if __name__ == "__main__":
    from app.core.db import SessionLocal

    with SessionLocal() as session:
        added = add_extra_listings(session)
        session.commit()
        print(f"Added {added} listings")
