def test_currencies_come_from_the_migration(make_client):
    currencies = make_client().get("/api/v1/currencies").json()
    by_code = {c["code"]: c for c in currencies}
    assert len(currencies) == 31
    assert by_code["INR"]["per_million_inr"] == 1_000_000
    assert by_code["USD"] == {
        "code": "USD",
        "name": "United States dollar",
        "symbol": "$",
        "per_million_inr": 10_778,
        "rate_date": "2026-12-10",
    }
    names = [c["name"] for c in currencies]
    assert names == sorted(names)
