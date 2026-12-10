"""Reference data for the seed: amenities, categories, exchange rates and tax rules.

Icons are lucide-react icon names (generic icons, not Airbnb's own artwork).
"""

from datetime import date
from fractions import Fraction

AMENITIES = [
    # code, name, icon, group
    ("wifi", "Wifi", "wifi", "Essentials"),
    ("kitchen", "Kitchen", "cooking-pot", "Essentials"),
    ("washer", "Washer", "washing-machine", "Essentials"),
    ("ac", "Air conditioning", "air-vent", "Essentials"),
    ("heating", "Heating", "heater", "Essentials"),
    ("tv", "TV", "tv", "Essentials"),
    ("workspace", "Dedicated workspace", "laptop", "Essentials"),
    ("hot_water", "Hot water", "shower-head", "Essentials"),
    ("pool", "Pool", "waves", "Features"),
    ("hot_tub", "Hot tub", "bath", "Features"),
    ("free_parking", "Free parking on premises", "car", "Features"),
    ("ev_charger", "EV charger", "plug-zap", "Features"),
    ("gym", "Gym", "dumbbell", "Features"),
    ("bbq", "BBQ grill", "flame", "Features"),
    ("fireplace", "Indoor fireplace", "flame-kindling", "Features"),
    ("balcony", "Patio or balcony", "sun", "Features"),
    ("garden", "Garden", "flower-2", "Features"),
    ("breakfast", "Breakfast", "coffee", "Features"),
    ("pets_allowed", "Pets allowed", "paw-print", "Features"),
    ("beach_access", "Beach access", "umbrella", "Location"),
    ("lake_access", "Lake access", "sailboat", "Location"),
    ("mountain_view", "Mountain view", "mountain", "Location"),
    ("sea_view", "Sea view", "sunset", "Location"),
    ("city_view", "City skyline view", "building-2", "Location"),
    ("smoke_alarm", "Smoke alarm", "alarm-smoke", "Safety"),
    ("co_alarm", "Carbon monoxide alarm", "triangle-alert", "Safety"),
    ("first_aid", "First aid kit", "briefcase-medical", "Safety"),
    ("fire_extinguisher", "Fire extinguisher", "fire-extinguisher", "Safety"),
    ("crib", "Cot", "baby", "Family"),
]

CATEGORIES = [
    # code, name, icon
    ("amazing_views", "Amazing views", "binoculars"),
    ("beachfront", "Beachfront", "waves"),
    ("mountains", "Mountains", "mountain"),
    ("heritage", "Heritage", "landmark"),
    ("lakefront", "Lakefront", "sailboat"),
    ("cabins", "Cabins", "tent-tree"),
    ("iconic_cities", "Iconic cities", "building-2"),
    ("tropical", "Tropical", "tree-palm"),
    ("desert", "Desert", "sun"),
    ("houseboats", "Houseboats", "ship"),
    ("farms", "Farms", "tractor"),
    ("islands", "Islands", "shell"),
    ("luxe", "Luxe", "gem"),
    ("countryside", "Countryside", "wheat"),
]

# Reference INR rates used to convert flat foreign-currency fees in the tax rules.
# Source: European Central Bank reference rates via https://api.frankfurter.dev
# (fetched 2026-12-11, rates dated 2026-12-10). AED isn't published by the ECB, so it is
# derived from the UAE dirham's fixed USD peg (3.6725 AED = 1 USD).
FX_SOURCE = "ECB reference rates via api.frankfurter.dev, dated 2026-12-10"
INR_PER = {
    "USD": Fraction("92.78"),
    "EUR": Fraction("100.7088"),
    "JPY": Fraction("0.57555"),
}
INR_PER["AED"] = INR_PER["USD"] / Fraction("3.6725")


def to_paise(amount: str, currency: str) -> int:
    """Convert a foreign amount to whole paise (rounded half-up)."""
    paise = Fraction(amount) * INR_PER[currency] * 100
    return int(paise + Fraction(1, 2))


GST_SINCE = date(2025, 9, 22)
LONG_AGO = date(2020, 1, 1)

# Simplified, guest-facing tax rules. Illustrative, not tax advice.
TAX_RULES = [
    dict(
        country="India",
        name="GST (5%)",
        kind="percent",
        rate_ppm=50_000,
        base="accommodation",
        max_avg_nightly=750_000,
        effective_from=GST_SINCE,
        source_url="https://www.airbnb.co.in/help/article/2522",
    ),
    dict(
        country="India",
        name="GST (18%)",
        kind="percent",
        rate_ppm=180_000,
        base="accommodation",
        min_avg_nightly=750_000,
        effective_from=GST_SINCE,
        source_url="https://www.airbnb.co.in/help/article/2522",
    ),
    dict(
        country="United States",
        region="New York",
        city="New York",
        name="NY sales tax",
        kind="percent",
        rate_ppm=88_750,
        base="accommodation_plus_fees",
        effective_from=LONG_AGO,
        source_url="https://www.airbnb.com/help/article/2295",
    ),
    dict(
        country="United States",
        region="New York",
        city="New York",
        name="NYC hotel unit fee",
        kind="per_unit_night",
        amount_paise=to_paise("1.50", "USD"),
        effective_from=LONG_AGO,
        source_url="https://www.airbnb.com/help/article/2295",
    ),
    dict(
        country="France",
        city="Paris",
        name="Taxe de séjour",
        kind="percent",
        rate_ppm=50_000,
        base="nightly",
        exempt_children=True,
        surcharge_bps=2500,
        effective_from=LONG_AGO,
        source_url="https://www.airbnb.fr/help/article/2284",
    ),
    dict(
        country="United Arab Emirates",
        city="Dubai",
        name="Tourism Dirham",
        kind="per_bedroom_night",
        amount_paise=to_paise("10", "AED"),
        effective_from=LONG_AGO,
        source_url="https://www.dubaidet.gov.ae/",
    ),
    dict(
        country="Japan",
        city="Tokyo",
        name="Tokyo accommodation tax",
        kind="percent",
        rate_ppm=30_000,
        base="nightly",
        min_nightly_per_person=to_paise("13000", "JPY"),
        effective_from=date(2027, 4, 1),
        source_url="https://www.tax.metro.tokyo.lg.jp/kazei/work/shukuhaku",
    ),
    dict(
        country="Greece",
        name="Climate resilience fee",
        kind="per_unit_night",
        amount_paise=to_paise("8", "EUR"),
        season_from_month=4,
        season_to_month=10,
        property_type_exclude="villa",
        effective_from=LONG_AGO,
        source_url="https://www.aade.gr/",
    ),
    dict(
        country="Greece",
        name="Climate resilience fee",
        kind="per_unit_night",
        amount_paise=to_paise("2", "EUR"),
        season_from_month=11,
        season_to_month=3,
        property_type_exclude="villa",
        effective_from=LONG_AGO,
        source_url="https://www.aade.gr/",
    ),
    dict(
        country="Greece",
        name="Climate resilience fee",
        kind="per_unit_night",
        amount_paise=to_paise("15", "EUR"),
        season_from_month=4,
        season_to_month=10,
        property_type_match="villa",
        effective_from=LONG_AGO,
        source_url="https://www.aade.gr/",
    ),
    dict(
        country="Greece",
        name="Climate resilience fee",
        kind="per_unit_night",
        amount_paise=to_paise("4", "EUR"),
        season_from_month=11,
        season_to_month=3,
        property_type_match="villa",
        effective_from=LONG_AGO,
        source_url="https://www.aade.gr/",
    ),
    dict(
        country="Maldives",
        name="T-GST (17%)",
        kind="percent",
        rate_ppm=170_000,
        base="accommodation",
        effective_from=LONG_AGO,
        source_url="https://www.mira.gov.mv/",
    ),
    dict(
        country="Maldives",
        name="Green tax",
        kind="per_guest_night",
        amount_paise=to_paise("6", "USD"),
        effective_from=LONG_AGO,
        source_url="https://www.mira.gov.mv/",
    ),
    dict(
        country="Indonesia",
        region="Bali",
        name="Hotel tax (PBJT)",
        kind="percent",
        rate_ppm=100_000,
        base="accommodation",
        effective_from=LONG_AGO,
        source_url="https://www.airbnb.com/help/article/2509",
    ),
]
