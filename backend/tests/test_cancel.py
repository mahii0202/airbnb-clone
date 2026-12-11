from tests.helpers import booking_body, day


def test_guest_cancels_and_dates_are_released(make_user, make_listing, make_client):
    host, guest, other = make_user(), make_user(), make_user()
    listing = make_listing(host)
    client = make_client(guest)
    booking = client.post("/api/v1/bookings", json=booking_body(listing.id, 10, 13)).json()

    r = client.post(f"/api/v1/bookings/{booking['id']}/cancel")
    assert r.status_code == 200 and r.json()["status"] == "cancelled"
    trips = client.get("/api/v1/me/trips").json()
    assert [t["id"] for t in trips["cancelled"]] == [booking["id"]] and trips["upcoming"] == []

    availability = client.get(f"/api/v1/listings/{listing.id}/availability").json()
    assert availability["booked"] == []
    rebook = make_client(other).post("/api/v1/bookings", json=booking_body(listing.id, 10, 13))
    assert rebook.status_code == 201

    again = client.post(f"/api/v1/bookings/{booking['id']}/cancel")
    assert again.status_code == 200 and again.json()["status"] == "cancelled"


def test_cannot_cancel_a_started_stay(db, make_user, make_listing, make_client):
    from app.models import Booking
    from tests.helpers import as_date

    host, guest = make_user(), make_user()
    listing = make_listing(host)
    booking = Booking(
        listing_id=listing.id,
        guest_id=guest.id,
        check_in=as_date(0),
        check_out=as_date(2),
        adults=1,
        nightly_price=1,
        nights=2,
        cleaning_fee=0,
        service_fee=0,
        tax_total=0,
        total=2,
        status="confirmed",
    )
    db.add(booking)
    db.commit()
    r = make_client(guest).post(f"/api/v1/bookings/{booking.id}/cancel")
    assert r.status_code == 409 and r.json()["error"]["code"] == "STAY_STARTED"


def test_only_the_guest_can_cancel(make_user, make_listing, make_client):
    host, guest = make_user(), make_user()
    listing = make_listing(host)
    booking = make_client(guest).post("/api/v1/bookings", json=booking_body(listing.id, 5, 7))
    booking_id = booking.json()["id"]
    for user in (host, make_user()):
        assert make_client(user).post(f"/api/v1/bookings/{booking_id}/cancel").status_code == 404
    assert make_client().post(f"/api/v1/bookings/{booking_id}/cancel").status_code == 401
    assert day(5) == booking.json()["check_in"]
