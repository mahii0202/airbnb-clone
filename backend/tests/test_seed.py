from sqlalchemy import func, select

from app.models import Booking, Listing, Review, User
from seed.more_listings import add_extra_listings
from seed.more_listings_data import EXTRA_HOSTS, EXTRA_LISTINGS
from seed.runner import PHOTO_MANIFEST, seed_if_empty

MANIFEST = __import__("json").loads(PHOTO_MANIFEST.read_text("utf-8"))


def test_seed_fills_an_empty_database_once(db):
    assert seed_if_empty(db) is True
    with_photos = sum(str(i) in MANIFEST for i in range(71, 71 + len(EXTRA_LISTINGS)))
    assert db.scalar(select(func.count(Listing.id))) == 70 + with_photos
    assert db.scalar(select(func.count(User.id))) >= 12
    assert db.scalar(select(func.count(Review.id))) > 0
    demo_trips = db.scalar(
        select(func.count(Booking.id))
        .join(User, User.id == Booking.guest_id)
        .where(User.email == "guest@demo.com")
    )
    assert demo_trips >= 2
    assert seed_if_empty(db) is False  # restarts never duplicate data


def test_seed_has_the_chosen_superhosts_and_sync_is_idempotent(db):
    from app.repositories.listings import superhost_ids
    from app.services.listings import SUPERHOST_MIN_RATING, SUPERHOST_MIN_REVIEWS
    from seed.superhosts import SUPERHOST_EMAILS, apply_superhosts

    seed_if_empty(db)
    hosts = {u.id: u.email for u in db.scalars(select(User))}
    found = superhost_ids(db, set(hosts), SUPERHOST_MIN_RATING, SUPERHOST_MIN_REVIEWS)
    expected = [e for e in SUPERHOST_EMAILS if e in hosts.values()]  # extras may be pending
    assert sorted(hosts[i] for i in found) == sorted(expected)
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


def test_extra_listings_have_private_addresses_and_bookings(db, monkeypatch, tmp_path):
    import json

    import seed.more_listings as more

    entry = {"url": "https://img.example.com/x.jpg", "alt": "x", "author": "A", "author_url": "u"}
    manifest = tmp_path / "photos.json"
    manifest.write_text(json.dumps({str(more.FIRST_INDEX): [entry]}), "utf-8")
    monkeypatch.setattr(more, "PHOTO_MANIFEST", manifest)
    seed_if_empty(db)
    extra = db.scalar(select(Listing).where(Listing.title == EXTRA_LISTINGS[0].spec.title))
    assert extra.street_address == EXTRA_LISTINGS[0].street_address
    assert extra.postal_code == EXTRA_LISTINGS[0].postal_code
    assert db.scalar(select(func.count(Booking.id)).where(Booking.listing_id == extra.id)) >= 6
    assert [p.url for p in extra.photos] == [entry["url"]]
    assert add_extra_listings(db) == 0  # already there, and the rest have no photos yet


def test_extra_listings_can_be_added_to_an_older_database(db, monkeypatch):
    """A database seeded before the extras existed gets them from the sync module."""
    import seed.more_listings as more

    monkeypatch.setattr(more, "add_extra_listings", lambda db: 0)
    seed_if_empty(db)  # the runner imports add_extra_listings late, so this skips them
    assert db.scalar(select(func.count(Listing.id))) == 70
    monkeypatch.undo()

    entry = {"url": "https://img.example.com/x.jpg", "alt": "x", "author": "A", "author_url": "u"}
    data = {
        str(i): [entry] for i in range(more.FIRST_INDEX, more.FIRST_INDEX + len(EXTRA_LISTINGS))
    }
    monkeypatch.setattr(more, "PHOTO_MANIFEST", _write(data))
    assert more.add_extra_listings(db) == len(EXTRA_LISTINGS)
    assert db.scalar(select(func.count(User.id))) == 12 + len(EXTRA_HOSTS)


def _write(data):
    import json
    import tempfile
    from pathlib import Path

    path = Path(tempfile.mkdtemp()) / "photos.json"
    path.write_text(json.dumps(data), "utf-8")
    return path


def test_photo_sync_swaps_a_rechosen_cover_but_not_host_photos(
    db, make_user, make_listing, tmp_path, monkeypatch
):
    import json

    from app.models import ListingPhoto
    from seed import photos_sync
    from seed.listings_data import LISTINGS

    host = make_user()
    seeded = make_listing(host, title=LISTINGS[0].title)
    edited = make_listing(host, title=LISTINGS[1].title)
    for listing in (seeded, edited):
        listing.photos.clear()
    db.flush()
    seeded.photos = [
        ListingPhoto(url=u, position=i, alt="x") for i, u in enumerate(["old", "r1", "r2"])
    ]
    edited.photos = [
        ListingPhoto(url=u, position=i, alt="x") for i, u in enumerate(["old", "mine"])
    ]
    db.commit()

    def e(url):
        return {"url": url, "alt": "x", "author": "A", "author_url": "u"}

    manifest = tmp_path / "photos.json"
    manifest.write_text(
        json.dumps({"1": [e("new"), e("r1"), e("r2")], "2": [e("new"), e("r1")]}), "utf-8"
    )
    monkeypatch.setattr(photos_sync, "PHOTO_MANIFEST", manifest)

    assert photos_sync.sync_photos(db) == 1
    db.refresh(seeded)
    db.refresh(edited)
    assert [p.url for p in seeded.photos] == ["new", "r1", "r2"]
    assert [p.url for p in edited.photos] == ["old", "mine"]
    assert photos_sync.sync_photos(db) == 0
