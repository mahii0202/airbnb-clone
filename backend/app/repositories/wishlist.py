from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import Listing, WishlistItem


def listings_for(db: Session, user_id: int) -> list[Listing]:
    return list(
        db.scalars(
            select(Listing)
            .join(WishlistItem, WishlistItem.listing_id == Listing.id)
            .where(WishlistItem.user_id == user_id, Listing.deleted_at.is_(None))
            .options(selectinload(Listing.photos))
            .order_by(WishlistItem.created_at.desc())
        ).all()
    )


def ids_for(db: Session, user_id: int) -> set[int]:
    return set(
        db.scalars(select(WishlistItem.listing_id).where(WishlistItem.user_id == user_id)).all()
    )


def get(db: Session, user_id: int, listing_id: int) -> WishlistItem | None:
    return db.get(WishlistItem, (user_id, listing_id))
