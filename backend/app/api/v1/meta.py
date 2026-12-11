from fastapi import APIRouter
from sqlalchemy import select, text

from app.api.deps import DB
from app.core.config import get_settings
from app.models import Currency
from app.repositories import listings as listings_repo
from app.schemas.currency import CurrencyOut
from app.schemas.listing import AmenityOut, CategoryOut, DestinationOut

router = APIRouter(tags=["meta"])


@router.get("/categories", response_model=list[CategoryOut])
def categories(db: DB):
    return listings_repo.all_categories(db)


@router.get("/amenities", response_model=list[AmenityOut])
def amenities(db: DB):
    return listings_repo.all_amenities(db)


@router.get("/destinations", response_model=list[DestinationOut])
def destinations(db: DB):
    """Cities that have listings, for the search box suggestions."""
    return [
        DestinationOut(
            city=c, region=r, country=k, listing_count=n, lat=round(lat, 5), lng=round(lng, 5)
        )
        for c, r, k, n, lat, lng in listings_repo.destinations(db)
    ]


@router.get("/currencies", response_model=list[CurrencyOut])
def currencies(db: DB):
    """Display currencies. Prices are stored and charged in INR; to show an amount in
    another currency: amount_in_inr * per_million_inr / 1_000_000."""
    return db.scalars(select(Currency).order_by(Currency.name)).all()


@router.get("/health")
def health(db: DB):
    db.execute(text("SELECT 1"))
    return {"status": "ok", "app": get_settings().app_name}
