"""Add the chosen seed photos to a database that was seeded before photos existed.

Usage:  python -m seed.photos_sync
It only touches seeded listings (matched by title) whose photos are still just the
placeholder, or whose cover photo was re-chosen while the rest of their photos are still
exactly the seed's. Host edits, bookings and reviews are left alone. Safe to run twice.
"""

import json

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.db import SessionLocal
from app.models import Listing
from seed.listings_data import LISTINGS
from seed.more_listings_data import EXTRA_LISTINGS
from seed.runner import PHOTO_MANIFEST, PLACEHOLDER_PHOTO, _photos


def sync_photos(db: Session) -> int:
    if not PHOTO_MANIFEST.exists():
        return 0
    manifest = json.loads(PHOTO_MANIFEST.read_text("utf-8"))
    by_title = {
        listing.title: listing
        for listing in db.scalars(select(Listing).options(selectinload(Listing.photos)))
    }
    updated = 0
    specs = [*LISTINGS, *(extra.spec for extra in EXTRA_LISTINGS)]
    for index, spec in enumerate(specs, start=1):
        listing = by_title.get(spec.title)
        if listing is None or str(index) not in manifest:
            continue
        current = [p.url for p in listing.photos]
        wanted = [e["url"] for e in manifest[str(index)]]
        if current == wanted:
            continue
        # Only the seed cover differs, so the host hasn't edited them: swap in the new cover.
        new_cover = len(current) == len(wanted) >= 2 and current[1:] == wanted[1:]
        if current != [PLACEHOLDER_PHOTO] and not new_cover:
            continue  # the host changed the photos
        listing.photos.clear()
        db.flush()  # remove the placeholder row first so position 0 is free
        listing.photos = _photos(manifest, index, spec.title)
        updated += 1
    db.commit()
    return updated


if __name__ == "__main__":
    with SessionLocal() as session:
        print(f"Updated photos for {sync_photos(session)} listings")
