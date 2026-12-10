"""Importing this package registers every table on Base.metadata (Alembic relies on it)."""

from app.models.base import Base
from app.models.booking import Booking, BookingTax
from app.models.currency import Currency
from app.models.listing import Listing, ListingPhoto
from app.models.reference import Amenity, Category, listing_amenities, listing_categories
from app.models.review import Review
from app.models.tax import TaxRule
from app.models.user import User
from app.models.wishlist import WishlistItem

__all__ = [
    "Amenity",
    "Base",
    "Booking",
    "BookingTax",
    "Category",
    "Currency",
    "Listing",
    "ListingPhoto",
    "Review",
    "TaxRule",
    "User",
    "WishlistItem",
    "listing_amenities",
    "listing_categories",
]
