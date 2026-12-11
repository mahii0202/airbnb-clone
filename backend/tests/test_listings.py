from tests.helpers import booking_body, day

NEW_LISTING = {
    "title": "Hilltop cabin with a view",
    "description": "A small cabin with a big deck and views over the valley.",
    "place_type": "entire_home",
    "property_type": "cabin",
    "max_guests": 3,
    "bedrooms": 1,
    "beds": 2,
    "bathrooms": 1,
    "price_per_night": 450_000,
    "cleaning_fee": 50_000,
    "city": "Manali",
    "region": "Himachal Pradesh",
    "country": "India",
    "street_address": "12 Log Hut Lane, Old Manali",
    "postal_code": "175131",
    "lat": 32.24,
    "lng": 77.19,
    "photos": [{"url": "https://images.example.com/a.jpg"}, {"url": "/seed/b.webp"}],
    "amenities": ["wifi", "heating"],
    "categories": ["cabins"],
}


def test_date_search_hides_booked_listings(make_user, make_listing, make_client):
    host, guest = make_user(), make_user()
    booked = make_listing(host, title="Booked villa")
    free = make_listing(host, title="Free villa")
    client = make_client(guest)
    client.post("/api/v1/bookings", json=booking_body(booked.id, 10, 14))

    def ids(**params):
        return [x["id"] for x in client.get("/api/v1/listings", params=params).json()["items"]]

    assert ids() == [booked.id, free.id]
    assert ids(check_in=day(12), check_out=day(13)) == [free.id]
    # Adjacent dates are fine.
    assert ids(check_in=day(14), check_out=day(16)) == [booked.id, free.id]


def test_search_filters(make_user, make_listing, make_client):
    host = make_user()
    goa = make_listing(host, price_per_night=300_000)
    big = make_listing(
        host,
        city="Jaipur",
        region="Rajasthan",
        max_guests=8,
        bedrooms=4,
        price_per_night=1_500_000,
        property_type="haveli",
    )
    client = make_client()

    def ids(**params):
        return [x["id"] for x in client.get("/api/v1/listings", params=params).json()["items"]]

    assert ids(location="rajasthan") == [big.id]
    assert ids(adults=6) == [big.id]
    assert ids(max_price=500_000) == [goa.id]
    assert ids(property_type=["haveli", "cabin"]) == [big.id]
    assert ids(bedrooms=3) == [big.id]


def test_search_pagination_and_date_validation(make_user, make_listing, make_client):
    host = make_user()
    for _ in range(3):
        make_listing(host)
    client = make_client()
    page = client.get("/api/v1/listings", params={"page": 2, "page_size": 2}).json()
    assert page["total"] == 3 and len(page["items"]) == 1 and page["page"] == 2
    r = client.get("/api/v1/listings", params={"check_in": day(3)})
    assert r.status_code == 422 and r.json()["error"]["code"] == "INVALID_DATES"


def test_create_update_delete_listing(make_user, make_client, reference_data):
    host, other = make_user(), make_user()
    owner = make_client(host)
    created = owner.post("/api/v1/listings", json=NEW_LISTING)
    assert created.status_code == 201, created.text
    listing = created.json()
    assert {a["code"] for a in listing["amenities"]} == {"wifi", "heating"}
    assert [p["position"] for p in listing["photos"]] == [0, 1]
    assert listing["host"]["id"] == host.id

    lid = listing["id"]
    assert (
        make_client(other).patch(f"/api/v1/listings/{lid}", json={"title": "Mine now!"}).status_code
        == 403
    )
    updated = owner.patch(
        f"/api/v1/listings/{lid}",
        json={"price_per_night": 500_000, "photos": [{"url": "/seed/c.webp"}]},
    )
    assert updated.json()["price_per_night"] == 500_000
    assert [p["url"] for p in updated.json()["photos"]] == ["/seed/c.webp"]

    assert make_client(other).delete(f"/api/v1/listings/{lid}").status_code == 403
    assert owner.delete(f"/api/v1/listings/{lid}").status_code == 204
    assert owner.get(f"/api/v1/listings/{lid}").status_code == 404
    assert owner.get("/api/v1/listings").json()["total"] == 0


def test_delete_blocked_while_upcoming_bookings(make_user, make_listing, make_client):
    host, guest = make_user(), make_user()
    listing = make_listing(host)
    make_client(guest).post("/api/v1/bookings", json=booking_body(listing.id, 5, 7))
    r = make_client(host).delete(f"/api/v1/listings/{listing.id}")
    assert r.status_code == 409
    assert r.json()["error"]["code"] == "LISTING_HAS_UPCOMING_BOOKINGS"


def test_unknown_amenity_rejected(make_user, make_client, reference_data):
    r = make_client(make_user()).post(
        "/api/v1/listings", json={**NEW_LISTING, "amenities": ["teleporter"]}
    )
    assert r.status_code == 422 and r.json()["error"]["code"] == "UNKNOWN_AMENITY"


def test_detail_quote_availability_reviews(make_user, make_listing, make_client):
    host, guest = make_user(), make_user()
    listing = make_listing(host)
    client = make_client(guest)
    client.post("/api/v1/bookings", json=booking_body(listing.id, 10, 12))

    detail = client.get(f"/api/v1/listings/{listing.id}").json()
    assert detail["host"]["listing_count"] == 1 and detail["rating"] is None

    booked = client.get(f"/api/v1/listings/{listing.id}/availability").json()["booked"]
    assert booked == [{"check_in": day(10), "check_out": day(12)}]

    q = client.get(
        f"/api/v1/listings/{listing.id}/quote",
        params={"check_in": day(20), "check_out": day(23), "adults": 2},
    ).json()
    assert (
        q["nights"] == 3
        and q["total"]
        == q["nightly_subtotal"] + q["cleaning_fee"] + q["service_fee"] + q["tax_total"]
    )

    assert client.get(f"/api/v1/listings/{listing.id}/reviews").json()["total"] == 0
    missing = client.get("/api/v1/listings/9999")
    assert missing.status_code == 404
    assert missing.json() == {"error": {"code": "NOT_FOUND", "message": "Listing not found"}}


def test_wishlist_is_idempotent(make_user, make_listing, make_client):
    user = make_user()
    listing = make_listing(make_user())
    client = make_client(user)
    assert client.put(f"/api/v1/me/wishlist/{listing.id}").status_code == 204
    assert client.put(f"/api/v1/me/wishlist/{listing.id}").status_code == 204
    assert [x["id"] for x in client.get("/api/v1/me/wishlist").json()] == [listing.id]
    assert client.delete(f"/api/v1/me/wishlist/{listing.id}").status_code == 204
    assert client.delete(f"/api/v1/me/wishlist/{listing.id}").status_code == 204
    assert client.get("/api/v1/me/wishlist").json() == []


def test_search_with_dates_prices_the_whole_stay(make_user, make_listing, make_client):
    listing = make_listing(make_user())
    client = make_client()
    params = {"check_in": day(10), "check_out": day(13), "adults": 2}

    card = client.get("/api/v1/listings", params=params).json()["items"][0]
    quote = client.get(f"/api/v1/listings/{listing.id}/quote", params=params).json()
    assert card["stay_nights"] == 3
    assert card["stay_total"] == quote["total"]

    without_dates = client.get("/api/v1/listings").json()["items"][0]
    assert without_dates["stay_total"] is None


def test_destinations_count_listings_per_city(make_user, make_listing, make_client):
    host = make_user()
    make_listing(host)
    make_listing(host)
    make_listing(host, city="Jaipur", region="Rajasthan", lat=26.9, lng=75.8)
    goa = {"city": "Goa", "region": "Goa", "country": "India", "listing_count": 2}
    jaipur = {"city": "Jaipur", "region": "Rajasthan", "country": "India", "listing_count": 1}
    assert make_client().get("/api/v1/destinations").json() == [
        {**goa, "lat": 15.5, "lng": 73.8},
        {**jaipur, "lat": 26.9, "lng": 75.8},
    ]


def test_address_is_private_and_hosting_makes_a_host(make_user, make_client, reference_data):
    host, guest, stranger = make_user(), make_user(), make_user()
    owner = make_client(host)
    assert owner.get("/api/v1/auth/me").json()["is_host"] is False

    lid = owner.post("/api/v1/listings", json=NEW_LISTING).json()["id"]
    assert owner.get("/api/v1/auth/me").json()["is_host"] is True

    public = make_client(stranger).get(f"/api/v1/listings/{lid}").json()
    assert "street_address" not in public and "postal_code" not in public
    assert make_client(stranger).get(f"/api/v1/host/listings/{lid}").status_code == 404
    mine = owner.get(f"/api/v1/host/listings/{lid}").json()
    assert (mine["street_address"], mine["postal_code"]) == (
        "12 Log Hut Lane, Old Manali",
        "175131",
    )

    # Guests see the address once they have booked.
    visitor = make_client(guest)
    booking = visitor.post("/api/v1/bookings", json=booking_body(lid, 5, 7)).json()
    assert booking["listing"]["street_address"] == "12 Log Hut Lane, Old Manali"

    owner.delete(f"/api/v1/listings/{lid}")  # blocked: upcoming stay
    visitor.post(f"/api/v1/bookings/{booking['id']}/cancel")
    assert owner.delete(f"/api/v1/listings/{lid}").status_code == 204
    assert owner.get("/api/v1/auth/me").json()["is_host"] is True  # still a host


def test_new_listing_needs_an_address(make_user, make_client, reference_data):
    owner = make_client(make_user())
    body = {k: v for k, v in NEW_LISTING.items() if k != "street_address"}
    assert owner.post("/api/v1/listings", json=body).status_code == 422
    bad_pin = {**NEW_LISTING, "postal_code": "<script>"}
    assert owner.post("/api/v1/listings", json=bad_pin).status_code == 422
