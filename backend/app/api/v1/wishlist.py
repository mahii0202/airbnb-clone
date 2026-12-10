from fastapi import APIRouter, Response, status

from app.api.deps import DB, CurrentUser
from app.schemas.listing import ListingCard
from app.services import wishlist as wishlist_service

router = APIRouter(prefix="/me/wishlist", tags=["wishlist"])


@router.get("", response_model=list[ListingCard])
def get_wishlist(db: DB, user: CurrentUser):
    return wishlist_service.list_items(db, user)


@router.put("/{listing_id}", status_code=status.HTTP_204_NO_CONTENT)
def save(listing_id: int, db: DB, user: CurrentUser):
    wishlist_service.add(db, user, listing_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete("/{listing_id}", status_code=status.HTTP_204_NO_CONTENT)
def unsave(listing_id: int, db: DB, user: CurrentUser):
    wishlist_service.remove(db, user, listing_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
