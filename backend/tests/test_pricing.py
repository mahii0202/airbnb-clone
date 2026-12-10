"""Pricing maths, including every tax-rule shape (pure functions, no database)."""

from datetime import date
from types import SimpleNamespace

from app.services.pricing import PricedListing, Stay, calculate_quote, round_to_rupee
from seed.reference import TAX_RULES, to_paise

RULES = [
    SimpleNamespace(id=i, **{**_defaults, **r})
    for i, r in enumerate(TAX_RULES, 1)
    for _defaults in [
        dict(
            region=None,
            city=None,
            rate_ppm=None,
            amount_paise=None,
            base="accommodation",
            exempt_children=False,
            min_avg_nightly=None,
            max_avg_nightly=None,
            min_nightly_per_person=None,
            season_from_month=None,
            season_to_month=None,
            surcharge_bps=None,
            property_type_match=None,
            property_type_exclude=None,
            effective_to=None,
        )
    ]
]


def listing(**kw) -> PricedListing:
    base = dict(
        price_per_night=500_000,
        cleaning_fee=0,
        bedrooms=1,
        property_type="apartment",
        country="India",
        region="Goa",
        city="Goa",
    )
    return PricedListing(**{**base, **kw})


def quote(lst, check_in, nights, adults=2, children=0):
    stay = Stay(check_in, date.fromordinal(check_in.toordinal() + nights), adults, children)
    return calculate_quote(lst, stay, RULES)


def taxes(q) -> dict[str, int]:
    return {t.name: t.amount for t in q.taxes}


def test_round_to_rupee_is_half_up():
    assert round_to_rupee(14950) == 15000  # ₹149.50 -> ₹150
    assert round_to_rupee(14949) == 14900


def test_totals_and_service_fee():
    q = quote(listing(price_per_night=400_000, cleaning_fee=100_000), date(2027, 1, 10), 3)
    assert q.nightly_subtotal == 1_200_000
    assert q.service_fee == 144_000  # 12% of ₹12,000 = ₹1,440
    assert q.total == 1_200_000 + 100_000 + 144_000 + q.tax_total


def test_gst_slab_boundary_7500_vs_7501():
    # One night, ₹7,000 + cleaning: average nightly incl. cleaning decides the slab.
    at_limit = quote(listing(price_per_night=700_000, cleaning_fee=50_000), date(2027, 1, 5), 1)
    assert taxes(at_limit) == {"GST (5%)": 37_500}  # 5% of ₹7,500
    above = quote(listing(price_per_night=700_000, cleaning_fee=50_100), date(2027, 1, 5), 1)
    assert taxes(above) == {"GST (18%)": 135_000}  # 18% of ₹7,501 = ₹1,350.18 -> ₹1,350


def test_gst_slab_uses_average_over_nights():
    # 2 nights x ₹7,400 + ₹200 cleaning = ₹15,000 -> average exactly ₹7,500 -> 5%.
    q = quote(listing(price_per_night=740_000, cleaning_fee=20_000), date(2027, 1, 5), 2)
    assert list(taxes(q)) == ["GST (5%)"]


def test_tokyo_tax_starts_1_april_2027():
    tokyo = listing(country="Japan", region="Tokyo", city="Tokyo", price_per_night=2_000_000)
    assert taxes(quote(tokyo, date(2027, 3, 31), 1)) == {}
    # ₹20,000 / 2 guests = ₹10,000 per person >= ¥13,000 (~₹7,482) -> 3%.
    assert taxes(quote(tokyo, date(2027, 4, 1), 1)) == {"Tokyo accommodation tax": 60_000}


def test_tokyo_threshold_is_per_person():
    tokyo = listing(country="Japan", region="Tokyo", city="Tokyo", price_per_night=2_000_000)
    # ₹20,000 / 3 guests = ₹6,667 per person, below ¥13,000 -> no tax.
    assert taxes(quote(tokyo, date(2027, 5, 1), 1, adults=3)) == {}


def test_santorini_season_counts_each_night():
    oia = listing(country="Greece", region="Santorini", city="Oia")
    # Oct 30, Oct 31 (high season) + Nov 1 (low season).
    q = quote(oia, date(2027, 10, 30), 3)
    assert q.taxes[0].name == "Climate resilience fee"
    expected = round_to_rupee(2 * to_paise("8", "EUR")) + round_to_rupee(to_paise("2", "EUR"))
    assert q.tax_total == expected


def test_santorini_villa_rate():
    villa = listing(country="Greece", region="Santorini", city="Oia", property_type="villa")
    q = quote(villa, date(2027, 7, 1), 2)
    assert q.tax_total == round_to_rupee(2 * to_paise("15", "EUR"))


def test_maldives_green_tax_per_guest_infants_free():
    lst = listing(
        country="Maldives",
        region="Kaafu Atoll",
        city="Maafushi",
        price_per_night=1_000_000,
        cleaning_fee=100_000,
    )
    # 2 adults + 1 child (infants aren't counted as guests), 2 nights.
    q = quote(lst, date(2027, 2, 1), 2, adults=2, children=1)
    t = taxes(q)
    assert t["Green tax"] == round_to_rupee(3 * 2 * to_paise("6", "USD"))
    assert t["T-GST (17%)"] == 357_000  # 17% of (₹20,000 + ₹1,000)


def test_paris_tax_only_on_adults_share_plus_surcharges():
    paris = listing(
        country="France", region="Île-de-France", city="Paris", price_per_night=1_000_000
    )
    q = quote(paris, date(2027, 3, 1), 1, adults=2, children=2)
    # 5% x ₹10,000 x (2 adults / 4 guests) x 1.25 = ₹312.50 -> ₹313
    assert taxes(q) == {"Taxe de séjour": 31_300}


def test_new_york_sales_tax_includes_service_fee_plus_unit_fee():
    ny = listing(
        country="United States",
        region="New York",
        city="New York",
        price_per_night=1_000_000,
        cleaning_fee=100_000,
    )
    q = quote(ny, date(2027, 1, 1), 2)
    # 8.875% of (₹20,000 + ₹1,000 cleaning + ₹2,400 service) = ₹2,076.75 -> ₹2,077
    assert taxes(q)["NY sales tax"] == 207_700
    assert taxes(q)["NYC hotel unit fee"] == round_to_rupee(2 * to_paise("1.50", "USD"))


def test_dubai_per_bedroom_and_london_untaxed():
    dubai = listing(country="United Arab Emirates", region="Dubai", city="Dubai", bedrooms=3)
    assert quote(dubai, date(2027, 1, 1), 2).tax_total == round_to_rupee(
        3 * 2 * to_paise("10", "AED")
    )
    london = listing(country="United Kingdom", region="England", city="London")
    assert quote(london, date(2027, 1, 1), 2).taxes == []
