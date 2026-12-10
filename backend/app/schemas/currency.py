from datetime import date

from app.schemas.common import ApiModel


class CurrencyOut(ApiModel):
    code: str
    name: str
    symbol: str
    per_million_inr: int
    rate_date: date
