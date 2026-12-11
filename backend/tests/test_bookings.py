from sqlalchemy import event, func, select

from app.models import Booking
from tests.helpers import as_date, booking_body, day


def test_adjacent_stays_allowed_and_overlap_rejected(make_user, make_listing, make_client):
    host, alice, bob = make_user("Host"), make_user("Alice"), make_user("Bob")
    listing = make_listing(host)
    a, b = make_client(alice), make_client(bob)

    assert a.post("/api/v1/bookings", json=booking_body(listing.id, 10, 13)).status_code == 201
    # Check-out day (13) can be someone else's check-in.
    assert b.post("/api/v1/bookings", json=booking_body(listing.id, 13, 15)).status_code == 201
    # 12 -> 14 overlaps both.
    r = b.post("/api/v1/bookings", json=booking_body(listing.id, 12, 14))
    assert r.status_code == 409
    assert r.json() == {
        "error": {"code": "BOOKING_CONFLICT", "message": "Those dates are no longer available"}
    }


def test_cancelled_bookings_do_not_block(db, make_user, make_listing, make_client):
    host, guest = make_user(), make_user()
    listing = make_listing(host)
    db.add(
        Booking(
            listing_id=listing.id,
            guest_id=guest.id,
            check_in=as_date(5),
            check_out=as_date(8),
            adults=1,
            nightly_price=1,
            nights=3,
            cleaning_fee=0,
            service_fee=0,
            tax_total=0,
            total=3,
            status="cancelled",
        )
    )
    db.commit()
    r = make_client(guest).post("/api/v1/bookings", json=booking_body(listing.id, 5, 8))
    assert r.status_code == 201


def test_booking_snapshots_price_and_taxes(make_user, make_listing, make_client):
    host, guest = make_user(), make_user()
    listing = make_listing(host, price_per_night=600_000, cleaning_fee=60_000)
    r = make_client(guest).post("/api/v1/bookings", json=booking_body(listing.id, 3, 5))
    body = r.json()
    assert body["nights"] == 2 and body["nightly_price"] == 600_000
    assert body["service_fee"] == 144_000
    assert body["taxes"] == [{"name": "GST (5%)", "amount": 63_000}]  # 5% of ₹12,600
    assert body["total"] == 1_200_000 + 60_000 + 144_000 + 63_000


def test_idempotency_key_returns_same_booking(db, make_user, make_listing, make_client):
    host, guest = make_user(), make_user()
    listing = make_listing(host)
    client = make_client(guest)
    headers = {"Idempotency-Key": "3f1c-checkout-page-1"}
    first = client.post("/api/v1/bookings", json=booking_body(listing.id, 4, 6), headers=headers)
    again = client.post("/api/v1/bookings", json=booking_body(listing.id, 4, 6), headers=headers)
    assert first.status_code == 201 and again.status_code == 200
    assert first.json()["id"] == again.json()["id"]
    other = client.post("/api/v1/bookings", json=booking_body(listing.id, 8, 9), headers=headers)
    assert other.status_code == 409 and other.json()["error"]["code"] == "IDEMPOTENCY_KEY_REUSED"
    assert db.scalar(select(func.count(Booking.id))) == 1


def test_booking_uses_begin_immediate(engine, make_user, make_listing, make_client):
    host, guest = make_user(), make_user()
    listing = make_listing(host)
    statements = []
    event.listen(engine, "before_cursor_execute", lambda *args: statements.append(args[2]))
    make_client(guest).post("/api/v1/bookings", json=booking_body(listing.id, 2, 4))
    begin = statements.index("BEGIN IMMEDIATE")
    overlap_check = next(i for i, s in enumerate(statements) if "EXISTS" in s and i > begin)
    insert = next(i for i, s in enumerate(statements) if s.startswith("INSERT INTO bookings"))
    assert begin < overlap_check < insert


def test_validation_rules(make_user, make_listing, make_client):
    host, guest = make_user(), make_user()
    listing = make_listing(host, max_guests=2)
    client = make_client(guest)

    def code(body):
        r = client.post("/api/v1/bookings", json=body)
        return r.status_code, r.json()["error"]["code"]

    assert code(booking_body(listing.id, -2, 1)) == (422, "INVALID_DATES")
    assert code(booking_body(listing.id, 5, 5)) == (422, "INVALID_DATES")
    assert code(booking_body(listing.id, 1, 40)) == (422, "TOO_MANY_NIGHTS")
    assert code(booking_body(listing.id, 1, 3, adults=2, children=1)) == (422, "TOO_MANY_GUESTS")
    assert code(booking_body(listing.id, 1, 3, pets=1)) == (422, "PETS_NOT_ALLOWED")
    own = make_client(host).post("/api/v1/bookings", json=booking_body(listing.id, 1, 3))
    assert own.status_code == 403


def test_booking_requires_login(make_user, make_listing, make_client):
    listing = make_listing(make_user())
    r = make_client().post("/api/v1/bookings", json=booking_body(listing.id, 1, 3))
    assert r.status_code == 401 and r.json()["error"]["code"] == "UNAUTHORIZED"


def test_trips_split_upcoming_and_past(db, make_user, make_listing, make_client):
    host, guest = make_user(), make_user()
    listing = make_listing(host)
    db.add(
        Booking(
            listing_id=listing.id,
            guest_id=guest.id,
            check_in=as_date(-10),
            check_out=as_date(-7),
            adults=1,
            nightly_price=1,
            nights=3,
            cleaning_fee=0,
            service_fee=0,
            tax_total=0,
            total=3,
            status="confirmed",
        )
    )
    db.commit()
    client = make_client(guest)
    client.post("/api/v1/bookings", json=booking_body(listing.id, 3, 5))
    trips = client.get("/api/v1/me/trips").json()
    assert [t["check_in"] for t in trips["upcoming"]] == [day(3)]
    assert [t["check_in"] for t in trips["past"]] == [day(-10)]


def test_booking_detail_visible_to_guest_and_host_only(make_user, make_listing, make_client):
    host, guest, stranger = make_user(), make_user(), make_user()
    listing = make_listing(host)
    booking = (
        make_client(guest).post("/api/v1/bookings", json=booking_body(listing.id, 3, 5)).json()
    )
    assert make_client(guest).get(f"/api/v1/bookings/{booking['id']}").status_code == 200
    assert make_client(host).get(f"/api/v1/bookings/{booking['id']}").status_code == 200
    assert make_client(stranger).get(f"/api/v1/bookings/{booking['id']}").status_code == 404
    reservations = make_client(host).get("/api/v1/host/reservations").json()
    assert [r["id"] for r in reservations] == [booking["id"]]


def test_booking_shows_where_the_stay_is_and_who_hosts(make_user, make_listing, make_client):
    host = make_user()
    listing = make_listing(host)
    booking = (
        make_client(make_user())
        .post("/api/v1/bookings", json=booking_body(listing.id, 5, 7))
        .json()
    )
    assert booking["listing"]["host_name"] == host.name
    assert (booking["listing"]["lat"], booking["listing"]["lng"]) == (listing.lat, listing.lng)
