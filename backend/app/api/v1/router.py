from fastapi import APIRouter

from app.api.v1 import auth, bookings, host, listings, meta, uploads, wishlist

api_router = APIRouter(prefix="/api/v1")
for module in (auth, listings, bookings, wishlist, host, uploads, meta):
    api_router.include_router(module.router)
