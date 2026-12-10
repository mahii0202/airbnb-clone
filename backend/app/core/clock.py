"""Single source of "today" so tests can freeze time."""

from datetime import date


def today() -> date:
    return date.today()
