from datetime import date

from sqlalchemy import CheckConstraint, String
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class Currency(Base):
    """A display currency. Prices are always stored and charged in INR; other currencies
    are shown by converting with a reference rate, the way Airbnb shows prices in the
    currency a visitor picks.

    per_million_inr: how many units of this currency 1,000,000 INR buys (an integer, so
    rates stay exact). Example: USD 10_778 means ₹1 = $0.010778.
    """

    __tablename__ = "currencies"
    __table_args__ = (CheckConstraint("per_million_inr > 0", name="rate_positive"),)

    code: Mapped[str] = mapped_column(String(3), primary_key=True)
    name: Mapped[str] = mapped_column(String(60))
    symbol: Mapped[str] = mapped_column(String(8))
    per_million_inr: Mapped[int]
    rate_date: Mapped[date]
