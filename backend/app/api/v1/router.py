from fastapi import APIRouter

from app.api.v1 import auth, bookings, host, listings, meta, wishlist

api_router = APIRouter(prefix="/api/v1")
for module in (auth, listings, bookings, wishlist, host, meta):
    api_router.include_router(module.router)
