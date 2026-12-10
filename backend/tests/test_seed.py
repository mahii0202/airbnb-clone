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
