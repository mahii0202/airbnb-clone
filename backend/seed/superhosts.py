"""Make the chosen seeded hosts Superhosts: their guests' reviews are consistently excellent.

Ratings are otherwise drawn per listing, which leaves every host's average near 4.5, below
the 4.8 a Superhost needs. This pass re-draws the ratings (and matching text) of seeded
reviews on these hosts' listings with its own random generator, so the rest of the seed
stays exactly the same.

Usage:  python -m seed.superhosts   (for a database seeded before this existed)
Hosts that already qualify are skipped and reviews by real users are never touched,
so it is safe to run twice.
"""

import random

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Listing, Review, User
from app.repositories import listings as listings_repo
from app.services.listings import SUPERHOST_MIN_RATING, SUPERHOST_MIN_REVIEWS
from seed.runner import GUESTS, SEED, _review_text

SUPERHOST_EMAILS = ("host@demo.com", "meera.pillai@example.com", "nisha.menon@example.com")


def _qualifies(db: Session, host_id: int) -> bool:
    _, rating, count = listings_repo.host_stats(db, host_id)
    return rating is not None and rating >= SUPERHOST_MIN_RATING and count >= SUPERHOST_MIN_REVIEWS


def apply_superhosts(db: Session) -> int:
    """Re-draw seeded reviews for the chosen hosts; returns how many hosts changed."""
    rng = random.Random(SEED + 1)
    seeded_guests = {email for _, email, _ in GUESTS}
    changed = 0
    for email in SUPERHOST_EMAILS:
        host = db.scalar(select(User).where(User.email == email))
        if host is None or _qualifies(db, host.id):
            continue
        rows = db.execute(
            select(Review, Listing.city)
            .join(Listing, Listing.id == Review.listing_id)
            .join(User, User.id == Review.author_id)
            .where(Listing.host_id == host.id, User.email.in_(seeded_guests))
            .order_by(Review.id)
        ).all()
        for review, city in rows:
            review.rating = rng.choices([4, 5], weights=[1, 9])[0]
            review.comment = _review_text(rng, review.rating, host.name, city)
        db.flush()
        changed += 1
    return changed


if __name__ == "__main__":
    from app.core.db import SessionLocal

    with SessionLocal() as session:
        count = apply_superhosts(session)
        session.commit()
        print(f"Superhost reviews applied for {count} host(s)")
