from datetime import date, timedelta

from tests.conftest import TODAY


def day(n: int) -> str:
    """ISO date n days after the frozen 'today'."""
    return (TODAY + timedelta(days=n)).isoformat()


def booking_body(listing_id: int, start: int, end: int, **kw) -> dict:
    return {
        "listing_id": listing_id,
        "check_in": day(start),
        "check_out": day(end),
        "adults": 2,
        **kw,
    }


def as_date(n: int) -> date:
    return TODAY + timedelta(days=n)
