from sqlalchemy.orm import Session

from app.models import User, WishlistItem
from app.repositories import wishlist as wishlist_repo
from app.schemas.listing import ListingCard
from app.services import listings as listing_service


def list_items(db: Session, user: User) -> list[ListingCard]:
    return listing_service.cards(db, wishlist_repo.listings_for(db, user.id))


def add(db: Session, user: User, listing_id: int) -> None:
    """Idempotent: saving an already-saved listing is not an error."""
    listing_service.get_listing_or_404(db, listing_id)
    if wishlist_repo.get(db, user.id, listing_id) is None:
        db.add(WishlistItem(user_id=user.id, listing_id=listing_id))
        db.commit()


def remove(db: Session, user: User, listing_id: int) -> None:
    """Idempotent: removing something not saved is not an error."""
    item = wishlist_repo.get(db, user.id, listing_id)
    if item is not None:
        db.delete(item)
        db.commit()
