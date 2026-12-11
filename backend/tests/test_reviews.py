import pytest

from app.models import Booking
from tests.helpers import as_date


@pytest.fixture
def stay(db, make_user, make_listing):
    """A host, a guest and a factory for the guest's stays at a given offset from today."""
    host, guest = make_user("Host"), make_user("Guest")
    listing = make_listing(host)

    def _stay(start: int, end: int, status: str = "confirmed") -> Booking:
        booking = Booking(
            listing_id=listing.id,
            guest_id=guest.id,
            check_in=as_date(start),
            check_out=as_date(end),
            adults=1,
            nightly_price=1,
            nights=end - start,
            cleaning_fee=0,
            service_fee=0,
            tax_total=0,
            total=end - start,
            status=status,
        )
        db.add(booking)
        db.commit()
        return booking

    _stay.host, _stay.guest, _stay.listing = host, guest, listing
    return _stay


REVIEW = {"rating": 4, "comment": "Lovely stay, great host and a quiet street."}


def test_guest_reviews_finished_stay(stay, make_client):
    booking = stay(-5, -2)
    client = make_client(stay.guest)
    r = client.post(f"/api/v1/bookings/{booking.id}/review", json=REVIEW)
    assert r.status_code == 201
    assert r.json()["rating"] == 4 and r.json()["author"]["id"] == stay.guest.id

    reviews = client.get(f"/api/v1/listings/{stay.listing.id}/reviews").json()
    assert [x["id"] for x in reviews["items"]] == [r.json()["id"]]
    listing = client.get(f"/api/v1/listings/{stay.listing.id}").json()
    assert listing["rating"] == 4.0 and listing["review_count"] == 1
    past = client.get("/api/v1/me/trips").json()["past"]
    assert past[0]["review_rating"] == 4


def test_checkout_day_counts_as_finished(stay, make_client):
    booking = stay(-3, 0)
    r = make_client(stay.guest).post(f"/api/v1/bookings/{booking.id}/review", json=REVIEW)
    assert r.status_code == 201


@pytest.mark.parametrize(
    ("start", "end", "status", "code"),
    [
        (-1, 2, "confirmed", "STAY_NOT_FINISHED"),
        (3, 5, "confirmed", "STAY_NOT_FINISHED"),
        (-5, -2, "cancelled", "BOOKING_CANCELLED"),
    ],
)
def test_review_refused(stay, make_client, start, end, status, code):
    booking = stay(start, end, status)
    r = make_client(stay.guest).post(f"/api/v1/bookings/{booking.id}/review", json=REVIEW)
    assert r.status_code == 409 and r.json()["error"]["code"] == code


def test_only_one_review_per_stay(stay, make_client):
    booking = stay(-5, -2)
    client = make_client(stay.guest)
    assert client.post(f"/api/v1/bookings/{booking.id}/review", json=REVIEW).status_code == 201
    r = client.post(f"/api/v1/bookings/{booking.id}/review", json=REVIEW)
    assert r.status_code == 409 and r.json()["error"]["code"] == "ALREADY_REVIEWED"


def test_only_the_guest_can_review(stay, make_client, make_user):
    booking = stay(-5, -2)
    for user in (stay.host, make_user()):
        r = make_client(user).post(f"/api/v1/bookings/{booking.id}/review", json=REVIEW)
        assert r.status_code == 404
    assert (
        make_client().post(f"/api/v1/bookings/{booking.id}/review", json=REVIEW).status_code == 401
    )


@pytest.mark.parametrize(
    "body", [{"rating": 0, "comment": "x" * 20}, {"rating": 5, "comment": "short"}]
)
def test_review_validation(stay, make_client, body):
    booking = stay(-5, -2)
    r = make_client(stay.guest).post(f"/api/v1/bookings/{booking.id}/review", json=body)
    assert r.status_code == 422


def _review_stays(stay, make_client, ratings):
    client = make_client(stay.guest)
    for i, rating in enumerate(ratings):
        booking = stay(-100 + i * 5, -98 + i * 5)
        body = {"rating": rating, "comment": "A review long enough to count."}
        assert client.post(f"/api/v1/bookings/{booking.id}/review", json=body).status_code == 201
    return client


def test_superhost_needs_ten_reviews_averaging_4_8(stay, make_client):
    client = _review_stays(stay, make_client, [5] * 9)
    url = f"/api/v1/listings/{stay.listing.id}"
    assert client.get(url).json()["host"]["is_superhost"] is False  # only 9 reviews

    _review_stays(stay, make_client, [4])  # 10 reviews, average 4.9
    detail = client.get(url).json()
    assert detail["host"]["is_superhost"] is True and detail["is_superhost"] is True
    cards = client.get("/api/v1/listings").json()["items"]
    assert [c["is_superhost"] for c in cards if c["id"] == stay.listing.id] == [True]


def test_low_average_is_not_superhost(stay, make_client):
    client = _review_stays(stay, make_client, [5] * 8 + [3, 3])  # average 4.6
    assert client.get(f"/api/v1/listings/{stay.listing.id}").json()["is_superhost"] is False
