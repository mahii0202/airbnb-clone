from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models import Review


def for_listing(
    db: Session, listing_id: int, page: int, page_size: int
) -> tuple[list[Review], int]:
    base = select(Review).where(Review.listing_id == listing_id)
    total = db.scalar(select(func.count()).select_from(base.subquery())) or 0
    items = db.scalars(
        base.options(selectinload(Review.author))
        .order_by(Review.created_at.desc(), Review.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return list(items), total
