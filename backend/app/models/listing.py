from datetime import datetime

from sqlalchemy import CheckConstraint, ForeignKey, Index, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, CreatedAtMixin
from app.models.reference import Amenity, Category, listing_amenities, listing_categories
from app.models.user import User

PLACE_TYPES = ("entire_home", "private_room", "shared_room")


class Listing(CreatedAtMixin, Base):
    """A place to stay. Money columns are integer paise (₹1 = 100 paise), never floats.

    Deleting a listing is a soft delete (deleted_at is set) so past bookings keep their
    listing and the host's history stays intact.
    """

    __tablename__ = "listings"
    __table_args__ = (
        CheckConstraint("max_guests >= 1", name="max_guests_min"),
        CheckConstraint("bedrooms >= 0", name="bedrooms_min"),
        CheckConstraint("beds >= 1", name="beds_min"),
        CheckConstraint("bathrooms >= 0", name="bathrooms_min"),
        CheckConstraint("price_per_night > 0", name="price_positive"),
        CheckConstraint("cleaning_fee >= 0", name="cleaning_fee_min"),
        CheckConstraint("lat BETWEEN -90 AND 90", name="lat_range"),
        CheckConstraint("lng BETWEEN -180 AND 180", name="lng_range"),
        CheckConstraint(
            "place_type IN ('entire_home', 'private_room', 'shared_room')", name="place_type"
        ),
        Index("ix_listings_location", "country", "region", "city"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    host_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="RESTRICT"), index=True)
    title: Mapped[str] = mapped_column(String(120))
    description: Mapped[str] = mapped_column(Text)
    place_type: Mapped[str] = mapped_column(String(20))
    property_type: Mapped[str] = mapped_column(String(30))
    max_guests: Mapped[int]
    bedrooms: Mapped[int]
    beds: Mapped[int]
    bathrooms: Mapped[int]
    pets_allowed: Mapped[bool] = mapped_column(default=False)
    price_per_night: Mapped[int] = mapped_column(index=True)
    cleaning_fee: Mapped[int] = mapped_column(default=0)
    city: Mapped[str] = mapped_column(String(100))
    region: Mapped[str] = mapped_column(String(100))
    country: Mapped[str] = mapped_column(String(100))
    # Private: shown only to the host and to guests with a booking.
    street_address: Mapped[str | None] = mapped_column(String(200))
    postal_code: Mapped[str | None] = mapped_column(String(12))
    lat: Mapped[float]
    lng: Mapped[float]
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.current_timestamp(), onupdate=func.current_timestamp()
    )
    deleted_at: Mapped[datetime | None]

    host: Mapped[User] = relationship()
    photos: Mapped[list["ListingPhoto"]] = relationship(
        back_populates="listing",
        order_by="ListingPhoto.position",
        cascade="all, delete-orphan",
    )
    amenities: Mapped[list[Amenity]] = relationship(secondary=listing_amenities)
    categories: Mapped[list[Category]] = relationship(secondary=listing_categories)


class ListingPhoto(CreatedAtMixin, Base):
    __tablename__ = "listing_photos"
    __table_args__ = (UniqueConstraint("listing_id", "position"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    listing_id: Mapped[int] = mapped_column(ForeignKey("listings.id", ondelete="CASCADE"))
    url: Mapped[str] = mapped_column(String(500))
    position: Mapped[int]
    alt: Mapped[str] = mapped_column(String(200), default="")
    credit_name: Mapped[str | None] = mapped_column(String(100))
    credit_url: Mapped[str | None] = mapped_column(String(500))

    listing: Mapped[Listing] = relationship(back_populates="photos")
