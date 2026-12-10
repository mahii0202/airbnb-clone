"""Price calculation: the single source of truth for /quote and for booking creation.

All money is integer paise (₹1 = 100 paise). Intermediate maths uses Fraction so nothing
is lost to float rounding; every line is rounded once, half-up, to a whole rupee.

total = nights x nightly price + cleaning fee + service fee + taxes
service fee = 12% of the nightly subtotal
taxes come from TaxRule rows matching the listing's place and the check-in date.
"""

from dataclasses import dataclass, field
from datetime import date, timedelta
from fractions import Fraction

SERVICE_FEE_BPS = 1200  # 12.00%


@dataclass(frozen=True)
class Stay:
    check_in: date
    check_out: date
    adults: int
    children: int = 0

    @property
    def nights(self) -> int:
        return (self.check_out - self.check_in).days

    def night_dates(self) -> list[date]:
        return [self.check_in + timedelta(days=i) for i in range(self.nights)]


@dataclass(frozen=True)
class PricedListing:
    """The listing fields pricing needs (keeps this module free of the ORM)."""

    price_per_night: int
    cleaning_fee: int
    bedrooms: int
    property_type: str
    country: str
    region: str
    city: str


@dataclass(frozen=True)
class TaxLine:
    name: str
    amount: int
    tax_rule_id: int | None = None


@dataclass
class Quote:
    nights: int
    nightly_price: int
    nightly_subtotal: int
    cleaning_fee: int
    service_fee: int
    taxes: list[TaxLine] = field(default_factory=list)

    @property
    def tax_total(self) -> int:
        return sum(t.amount for t in self.taxes)

    @property
    def total(self) -> int:
        return self.nightly_subtotal + self.cleaning_fee + self.service_fee + self.tax_total


def round_to_rupee(paise: Fraction | int) -> int:
    """Round half-up to a whole rupee, returned in paise."""
    rupees = Fraction(paise) / 100
    return int(rupees + Fraction(1, 2)) * 100 if rupees >= 0 else -round_to_rupee(-paise)


def _in_season(month: int, start: int | None, end: int | None) -> bool:
    if start is None or end is None:
        return True
    if start <= end:
        return start <= month <= end
    return month >= start or month <= end  # wraps the year, e.g. Nov (11) -> Mar (3)


def rule_applies(rule, listing: PricedListing, check_in: date) -> bool:
    """Place, property type and effective-date filters (not slabs or seasons)."""
    if rule.country != listing.country:
        return False
    if rule.region is not None and rule.region != listing.region:
        return False
    if rule.city is not None and rule.city != listing.city:
        return False
    if rule.property_type_match and rule.property_type_match != listing.property_type:
        return False
    if rule.property_type_exclude and rule.property_type_exclude == listing.property_type:
        return False
    if check_in < rule.effective_from:
        return False
    return not (rule.effective_to is not None and check_in >= rule.effective_to)


def _tax_amount(rule, listing: PricedListing, stay: Stay, subtotal: int, service_fee: int):
    """Exact (unrounded) amount of one rule for this stay, or None if it doesn't apply."""
    nights = stay.nights
    accommodation = subtotal + listing.cleaning_fee
    taxable_guests = stay.adults + (0 if rule.exempt_children else stay.children)

    # Slab: average nightly amount incl. cleaning, min exclusive / max inclusive.
    # Compared as totals (avg x nights) to avoid dividing.
    if rule.min_avg_nightly is not None and accommodation <= rule.min_avg_nightly * nights:
        return None
    if rule.max_avg_nightly is not None and accommodation > rule.max_avg_nightly * nights:
        return None
    # Per-person threshold (Tokyo): nightly price / all guests must reach the minimum.
    guests = stay.adults + stay.children
    if (
        rule.min_nightly_per_person is not None
        and Fraction(listing.price_per_night, guests) < rule.min_nightly_per_person
    ):
        return None

    if rule.kind == "percent":
        if not _in_season(stay.check_in.month, rule.season_from_month, rule.season_to_month):
            return None
        base = {
            "nightly": subtotal,
            "accommodation": accommodation,
            "accommodation_plus_fees": accommodation + service_fee,
        }[rule.base]
        amount = Fraction(base * rule.rate_ppm, 1_000_000)
        if rule.exempt_children:
            # Per-person tax (Paris): only the adults' share of the price is taxed.
            amount = amount * Fraction(stay.adults, guests)
    else:
        # Per-night fees: count the nights that fall inside the season.
        season_nights = sum(
            1
            for night in stay.night_dates()
            if _in_season(night.month, rule.season_from_month, rule.season_to_month)
        )
        if season_nights == 0:
            return None
        units = {
            "per_unit_night": 1,
            "per_guest_night": taxable_guests,
            "per_bedroom_night": max(listing.bedrooms, 1),
        }[rule.kind]
        amount = Fraction(rule.amount_paise * units * season_nights)

    if rule.surcharge_bps:
        amount = amount * Fraction(10_000 + rule.surcharge_bps, 10_000)
    return amount


def calculate_quote(listing: PricedListing, stay: Stay, tax_rules) -> Quote:
    subtotal = stay.nights * listing.price_per_night
    service_fee = round_to_rupee(Fraction(subtotal * SERVICE_FEE_BPS, 10_000))
    quote = Quote(
        nights=stay.nights,
        nightly_price=listing.price_per_night,
        nightly_subtotal=subtotal,
        cleaning_fee=listing.cleaning_fee,
        service_fee=service_fee,
    )
    for rule in tax_rules:
        if not rule_applies(rule, listing, stay.check_in):
            continue
        amount = _tax_amount(rule, listing, stay, subtotal, service_fee)
        if amount is None:
            continue
        rounded = round_to_rupee(amount)
        if rounded > 0:
            quote.taxes.append(TaxLine(name=rule.name, amount=rounded, tax_rule_id=rule.id))
    return quote
