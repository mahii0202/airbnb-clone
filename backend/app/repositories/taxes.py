from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import TaxRule


def for_country(db: Session, country: str) -> list[TaxRule]:
    """Candidate rules; pricing.rule_applies narrows them by city, type and date."""
    return list(
        db.scalars(select(TaxRule).where(TaxRule.country == country).order_by(TaxRule.id)).all()
    )
