from fastapi import APIRouter
from sqlalchemy import text

from app.api.deps import DB
from app.core.config import get_settings
from app.repositories import listings as listings_repo
from app.schemas.listing import AmenityOut, CategoryOut

router = APIRouter(tags=["meta"])


@router.get("/categories", response_model=list[CategoryOut])
def categories(db: DB):
    return listings_repo.all_categories(db)


@router.get("/amenities", response_model=list[AmenityOut])
def amenities(db: DB):
    return listings_repo.all_amenities(db)


@router.get("/health")
def health(db: DB):
    db.execute(text("SELECT 1"))
    return {"status": "ok", "app": get_settings().app_name}
