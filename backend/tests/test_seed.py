from sqlalchemy import func, select

from app.models import Booking, Listing, Review, User
from seed.runner import seed_if_empty


def test_seed_fills_an_empty_database_once(db):
    assert seed_if_empty(db) is True
    assert db.scalar(select(func.count(Listing.id))) == 70
    assert db.scalar(select(func.count(User.id))) == 12
    assert db.scalar(select(func.count(Review.id))) > 0
    demo_trips = db.scalar(
        select(func.count(Booking.id))
        .join(User, User.id == Booking.guest_id)
        .where(User.email == "guest@demo.com")
    )
    assert demo_trips >= 2
    assert seed_if_empty(db) is False  # restarts never duplicate data


def test_seed_has_two_superhosts_and_sync_is_idempotent(db):
    from app.repositories.listings import superhost_ids
    from app.services.listings import SUPERHOST_MIN_RATING, SUPERHOST_MIN_REVIEWS
    from seed.superhosts import SUPERHOST_EMAILS, apply_superhosts

    seed_if_empty(db)
    hosts = {u.id: u.email for u in db.scalars(select(User))}
    found = superhost_ids(db, set(hosts), SUPERHOST_MIN_RATING, SUPERHOST_MIN_REVIEWS)
    assert sorted(hosts[i] for i in found) == sorted(SUPERHOST_EMAILS)
    assert apply_superhosts(db) == 0  # already Superhosts: nothing to change


def test_photo_sync_only_replaces_placeholders(db, make_user, make_listing, tmp_path, monkeypatch):
    import json

    from seed import photos_sync
    from seed.listings_data import LISTINGS

    host = make_user()
    waiting = make_listing(host, title=LISTINGS[0].title)
    waiting.photos[0].url = photos_sync.PLACEHOLDER_PHOTO
    edited = make_listing(host, title=LISTINGS[1].title)  # has its own photo already
    db.commit()

    manifest = tmp_path / "photos.json"
    entry = {"url": "https://img.example.com/x.jpg", "alt": "x", "author": "A", "author_url": "u"}
    manifest.write_text(json.dumps({"1": [entry, entry], "2": [entry]}), "utf-8")
    monkeypatch.setattr(photos_sync, "PHOTO_MANIFEST", manifest)

    assert photos_sync.sync_photos(db) == 1
    db.refresh(waiting)
    db.refresh(edited)
    assert [p.url for p in waiting.photos] == [entry["url"]] * 2
    assert [p.url for p in edited.photos] == ["/seed/test.webp"]
    assert photos_sync.sync_photos(db) == 0  # running again changes nothing
