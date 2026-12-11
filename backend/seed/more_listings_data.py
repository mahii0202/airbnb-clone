"""Extra seed listings, generated from hand-written neighbourhood data.

The first 70 listings (listings_data.py) are written one by one. These ~210 more fill the
home page rows: 9 more per Indian destination and 6 per international one. Each gets a
neighbourhood, a private street address and postal code, and a title and description
built from the place's own features. Generation is deterministic (fixed seed), so a fresh
seed and an update of an existing database produce the same listings.

All names of neighbourhoods and streets are real places; house numbers are made up and
coordinates are a neighbourhood centre plus a small random offset, never a real home.
"""

import random
from dataclasses import dataclass

from seed.listings_data import DESTINATIONS, ListingSpec

SEED = 20261213
PER_INDIAN_DESTINATION = 9
PER_FOREIGN_DESTINATION = 6

# name, email, joined (years ago)
EXTRA_HOSTS = [
    ("Farah Siddiqui", "farah.siddiqui@example.com", 4),
    ("Rahul Verma", "rahul.verma@example.com", 6),
    ("Tenzin Norbu", "tenzin.norbu@example.com", 5),
    ("Isabelle Laurent", "isabelle.laurent@example.com", 7),
    ("Kenji Watanabe", "kenji.watanabe@example.com", 3),
    ("Nisha Menon", "nisha.menon@example.com", 8),
]


@dataclass(frozen=True)
class Hood:
    name: str
    lat: float
    lng: float
    postal: str
    street: str = ""  # foreign addresses use a real street in the neighbourhood
    city: str | None = None  # overrides the destination city (Santorini villages, atolls)


@dataclass(frozen=True)
class Area:
    hoods: tuple[Hood, ...]
    types: tuple[str, ...]
    features: tuple[str, ...]
    price_factor: float
    jitter: float = 0.004  # degrees; small near lakes, rivers and coasts


H = Hood
AREAS: dict[str, Area] = {
    "goa": Area(
        (
            H("Candolim", 15.5180, 73.7700, "403515"),
            H("Calangute", 15.5435, 73.7690, "403516"),
            H("Anjuna", 15.5800, 73.7470, "403509"),
            H("Assagao", 15.5950, 73.7700, "403507"),
            H("Fontainhas", 15.4975, 73.8300, "403001"),
            H("Palolem", 15.0100, 74.0260, "403702"),
            H("Siolim", 15.6200, 73.7650, "403517"),
        ),
        ("villa", "apartment", "cottage", "house", "bungalow", "guesthouse"),
        (
            "a plunge pool",
            "a sea-breeze balcony",
            "a shaded verandah",
            "a garden hammock",
            "a rooftop deck",
            "Portuguese tiles",
        ),
        1.2,
    ),
    "manali": Area(
        (
            H("Old Manali", 32.2560, 77.1800, "175131"),
            H("Vashisht", 32.2650, 77.1890, "175103"),
            H("Aleo", 32.2330, 77.1870, "175131"),
            H("Prini", 32.2150, 77.1820, "175143"),
            H("Jagatsukh", 32.2000, 77.2000, "175143"),
        ),
        ("cabin", "cottage", "guesthouse", "house", "apartment"),
        (
            "apple orchard views",
            "a wood-burning stove",
            "a snow-peak terrace",
            "a riverside garden",
            "deodar forest views",
        ),
        1.0,
    ),
    "shimla": Area(
        (
            H("Jakhu", 31.1010, 77.1840, "171001"),
            H("Chotta Shimla", 31.0950, 77.1820, "171002"),
            H("Mashobra", 31.1280, 77.2290, "171007"),
            H("Kufri", 31.0980, 77.2670, "171012"),
            H("Summer Hill", 31.1060, 77.1520, "171005"),
        ),
        ("cottage", "bungalow", "apartment", "guesthouse", "house"),
        (
            "valley views",
            "a colonial fireplace",
            "a pine-shaded lawn",
            "a glass sunroom",
            "a sunny reading nook",
        ),
        1.0,
    ),
    "rishikesh": Area(
        (
            H("Tapovan", 30.1270, 78.3250, "249192"),
            H("Laxman Jhula", 30.1255, 78.3260, "249302"),
            H("High Bank", 30.1290, 78.3180, "249201"),
            H("Shivpuri", 30.1440, 78.3940, "249192"),
            H("Swarg Ashram", 30.1190, 78.3180, "249304"),
        ),
        ("guesthouse", "apartment", "tent", "cottage", "villa"),
        ("a yoga deck", "Ganga views", "a quiet courtyard", "a riverside garden", "a rooftop café"),
        0.9,
        0.002,
    ),
    "leh": Area(
        (
            H("Changspa", 34.1700, 77.5700, "194101"),
            H("Sankar", 34.1750, 77.5850, "194101"),
            H("Skara", 34.1550, 77.5650, "194101"),
            H("Choglamsar", 34.1080, 77.6040, "194104"),
            H("Chubi", 34.1690, 77.5920, "194101"),
        ),
        ("guesthouse", "house", "tent", "apartment"),
        (
            "a barley-field garden",
            "Stok Kangri views",
            "a sunny glass room",
            "a traditional Ladakhi kitchen",
            "a rooftop for stargazing",
        ),
        1.0,
    ),
    "jaipur": Area(
        (
            H("C-Scheme", 26.9080, 75.8000, "302001"),
            H("Civil Lines", 26.9050, 75.7800, "302006"),
            H("Bani Park", 26.9300, 75.7900, "302016"),
            H("Amer", 26.9850, 75.8510, "302028"),
            H("Malviya Nagar", 26.8550, 75.8150, "302017"),
            H("Raja Park", 26.8950, 75.8300, "302004"),
        ),
        ("haveli", "apartment", "house", "guesthouse", "villa", "farmhouse"),
        (
            "a jharokha balcony",
            "a courtyard fountain",
            "block-printed interiors",
            "a rooftop with fort views",
            "a marble verandah",
            "a pool garden",
        ),
        1.0,
    ),
    "udaipur": Area(
        (
            H("Hanuman Ghat", 24.5800, 73.6790, "313001"),
            H("Ambamata", 24.5950, 73.6820, "313001"),
            H("Fateh Sagar", 24.6020, 73.6800, "313004"),
            H("Hiran Magri", 24.5550, 73.7200, "313002"),
            H("Bhatiyani Chohatta", 24.5790, 73.6870, "313001"),
        ),
        ("haveli", "apartment", "villa", "guesthouse", "house"),
        (
            "lake-view windows",
            "a rooftop terrace",
            "hand-painted walls",
            "a courtyard pool",
            "Aravalli hill views",
        ),
        1.15,
        0.002,
    ),
    "jaisalmer": Area(
        (
            H("Fort", 26.9120, 70.9120, "345001"),
            H("Gadisar", 26.9070, 70.9220, "345001"),
            H("Dhibba Para", 26.9180, 70.9050, "345001"),
            H("Sam Road", 26.9000, 70.8800, "345001"),
            H("Sam Dunes", 26.8400, 70.5500, "345001"),
        ),
        ("haveli", "tent", "guesthouse", "house"),
        (
            "golden sandstone walls",
            "a desert-sunset rooftop",
            "a carved stone balcony",
            "fort views",
            "a fire pit under the stars",
        ),
        1.0,
    ),
    "agra": Area(
        (
            H("Taj Ganj", 27.1680, 78.0450, "282001"),
            H("Fatehabad Road", 27.1600, 78.0400, "282001"),
            H("Sadar Bazaar", 27.1600, 78.0100, "282001"),
            H("Civil Lines", 27.1990, 78.0060, "282002"),
            H("Kamla Nagar", 27.2100, 78.0250, "282005"),
        ),
        ("apartment", "guesthouse", "house", "bungalow"),
        (
            "Taj Mahal views",
            "a rooftop terrace",
            "a quiet garden",
            "Mughal-style arches",
            "a sunny courtyard",
        ),
        1.0,
    ),
    "varanasi": Area(
        (
            H("Assi Ghat", 25.2885, 83.0030, "221005"),
            H("Bengali Tola", 25.2990, 83.0040, "221001"),
            H("Dashashwamedh", 25.3075, 83.0060, "221001"),
            H("Lanka", 25.2780, 82.9990, "221005"),
            H("Sigra", 25.3180, 82.9850, "221010"),
        ),
        ("guesthouse", "haveli", "apartment", "house"),
        (
            "Ganga views",
            "a sunrise rooftop",
            "old-city lanes outside",
            "a courtyard well",
            "a music room",
        ),
        0.9,
        0.002,
    ),
    "darjeeling": Area(
        (
            H("Chowrasta", 27.0440, 88.2660, "734101"),
            H("Ghoom", 27.0100, 88.2500, "734102"),
            H("Lebong", 27.0560, 88.2730, "734105"),
            H("Jalapahar", 27.0330, 88.2700, "734101"),
            H("Happy Valley", 27.0560, 88.2600, "734101"),
        ),
        ("cottage", "bungalow", "guesthouse", "apartment"),
        (
            "Kanchenjunga views",
            "a tea-garden view",
            "a wood-panelled sitting room",
            "a sunny bay window",
            "a pine forest walk",
        ),
        1.0,
    ),
    "munnar": Area(
        (
            H("Pallivasal", 10.0420, 77.0550, "685565"),
            H("Devikulam", 10.0640, 77.1030, "685613"),
            H("Anachal", 10.0110, 77.0200, "685565"),
            H("Chinnakanal", 10.0410, 77.1600, "685618"),
            H("Munnar Town", 10.0890, 77.0600, "685612"),
        ),
        ("cottage", "cabin", "bungalow", "villa", "guesthouse"),
        (
            "tea-estate views",
            "a misty valley deck",
            "a spice garden",
            "a stream at the gate",
            "a glass-walled lounge",
        ),
        1.0,
    ),
    "alleppey": Area(
        (
            H("Punnamada", 9.5150, 76.3500, "688006"),
            H("Kainakary", 9.4700, 76.3800, "688501"),
            H("Mararikulam", 9.6000, 76.3070, "688549"),
            H("Alleppey Beach", 9.4900, 76.3260, "688012"),
            H("Kuttanad", 9.4000, 76.4300, "688503"),
        ),
        ("houseboat", "cottage", "villa", "guesthouse", "house"),
        (
            "backwater views",
            "a canoe at the jetty",
            "a coconut grove",
            "a lagoon-side deck",
            "home-cooked Kerala meals",
        ),
        1.0,
        0.002,
    ),
    "coorg": Area(
        (
            H("Madikeri", 12.4240, 75.7380, "571201"),
            H("Virajpet", 12.1960, 75.8050, "571218"),
            H("Kushalnagar", 12.4580, 75.9590, "571234"),
            H("Siddapur", 12.3050, 75.8600, "571253"),
            H("Bhagamandala", 12.3870, 75.5300, "571247"),
        ),
        ("villa", "cottage", "farmhouse", "guesthouse", "bungalow"),
        (
            "coffee-estate views",
            "a pepper-vine verandah",
            "a private plantation walk",
            "a misty-hill pool",
            "a bonfire lawn",
        ),
        1.0,
    ),
    "ooty": Area(
        (
            H("Fernhill", 11.3980, 76.6890, "643004"),
            H("Lovedale", 11.3800, 76.7150, "643003"),
            H("Charing Cross", 11.4100, 76.7030, "643001"),
            H("Coonoor", 11.3530, 76.7950, "643101"),
            H("Kotagiri", 11.4200, 76.8600, "643217"),
        ),
        ("cottage", "cabin", "bungalow", "guesthouse", "apartment"),
        (
            "a rose garden",
            "eucalyptus-forest views",
            "a colonial fireplace",
            "a tea-garden deck",
            "a sunny conservatory",
        ),
        1.0,
    ),
    "pondicherry": Area(
        (
            H("White Town", 11.9330, 79.8320, "605001"),
            H("Heritage Town", 11.9360, 79.8300, "605001"),
            H("Auroville", 12.0050, 79.8100, "605101"),
            H("Serenity Beach", 11.9750, 79.8370, "605104"),
            H("Lawspet", 11.9580, 79.8120, "605008"),
        ),
        ("villa", "apartment", "house", "guesthouse", "cottage"),
        (
            "a bougainvillea courtyard",
            "French-colonial shutters",
            "a cycle to the beach",
            "a frangipani garden",
            "a rooftop with sea glimpses",
        ),
        1.0,
        0.002,
    ),
    "havelock": Area(
        (
            H("Govind Nagar", 11.9840, 93.0040, "744211"),
            H("Vijay Nagar", 11.9620, 93.0230, "744211"),
            H("Radhanagar", 11.9850, 92.9620, "744211"),
            H("Kalapathar", 11.9450, 93.0280, "744211"),
        ),
        ("cottage", "villa", "guesthouse", "bungalow"),
        (
            "a jungle-edge deck",
            "a beach path",
            "an outdoor shower",
            "a hammock garden",
            "snorkel gear for guests",
        ),
        1.1,
        0.002,
    ),
    "mumbai": Area(
        (
            H("Bandra West", 19.0600, 72.8350, "400050"),
            H("Colaba", 18.9150, 72.8280, "400005"),
            H("Juhu", 19.1000, 72.8340, "400049"),
            H("Lower Parel", 18.9950, 72.8300, "400013"),
            H("Andheri West", 19.1360, 72.8320, "400053"),
            H("Fort", 18.9330, 72.8350, "400001"),
        ),
        ("apartment", "loft", "house"),
        (
            "a sea-facing window",
            "a skyline balcony",
            "Art Deco details",
            "a work-from-home desk",
            "a leafy lane outside",
        ),
        1.6,
        0.002,
    ),
    "bali": Area(
        (
            H("Penestanan", -8.5050, 115.2500, "80571", "Jalan Raya Penestanan"),
            H("Sayan", -8.5000, 115.2450, "80571", "Jalan Raya Sayan"),
            H("Nyuh Kuning", -8.5190, 115.2600, "80571", "Jalan Nyuh Bulan"),
            H("Tegallalang", -8.4320, 115.2790, "80561", "Jalan Raya Tegallalang"),
            H("Peliatan", -8.5200, 115.2720, "80571", "Jalan Cok Rai Pudak"),
        ),
        ("villa", "bungalow", "guesthouse", "house"),
        (
            "rice-terrace views",
            "a jungle plunge pool",
            "an open-air bathroom",
            "a yoga pavilion",
            "daily breakfast",
        ),
        1.8,
    ),
    "dubai": Area(
        (
            H("Downtown", 25.1950, 55.2750, "00000", "Mohammed Bin Rashid Boulevard"),
            H("Al Barsha", 25.1100, 55.2000, "00000", "Al Barsha 1 Street 17"),
            H("Jumeirah", 25.2050, 55.2520, "00000", "Al Wasl Road"),
            H("Al Fahidi", 25.2630, 55.2990, "00000", "Al Fahidi Street"),
            H("Jumeirah Village Circle", 25.0600, 55.2100, "00000", "District 12 Street"),
        ),
        ("apartment", "villa", "loft"),
        (
            "Burj Khalifa views",
            "a private pool",
            "a rooftop gym",
            "a sunset balcony",
            "a quiet courtyard",
        ),
        3.5,
        0.003,
    ),
    "paris": Area(
        (
            H("Le Marais", 48.8590, 2.3610, "75004", "Rue des Rosiers"),
            H("Montmartre", 48.8860, 2.3410, "75018", "Rue Lepic"),
            H("Saint-Germain", 48.8540, 2.3330, "75006", "Rue du Bac"),
            H("Canal Saint-Martin", 48.8710, 2.3650, "75010", "Rue de Lancry"),
            H("Latin Quarter", 48.8470, 2.3480, "75005", "Rue Mouffetard"),
            H("Batignolles", 48.8840, 2.3170, "75017", "Rue des Dames"),
        ),
        ("apartment", "loft", "house"),
        (
            "a Juliet balcony",
            "parquet floors",
            "rooftop views",
            "a courtyard garden",
            "a café on the corner",
        ),
        3.2,
        0.002,
    ),
    "london": Area(
        (
            H("Shoreditch", 51.5260, -0.0780, "E2 7DJ", "Redchurch Street"),
            H("Notting Hill", 51.5110, -0.2010, "W11 2DY", "Portobello Road"),
            H("Islington", 51.5380, -0.1030, "N1 1QP", "Upper Street"),
            H("Camden", 51.5390, -0.1430, "NW1 8NH", "Camden Road"),
            H("Clapham", 51.4620, -0.1380, "SW4 7AA", "Clapham Road"),
            H("Greenwich", 51.4770, -0.0060, "SE10 9JN", "Royal Hill"),
        ),
        ("apartment", "house", "loft"),
        (
            "a garden patio",
            "a bay window",
            "exposed brick",
            "a park on the doorstep",
            "a sunny roof terrace",
        ),
        3.5,
        0.003,
    ),
    "newyork": Area(
        (
            H("West Village", 40.7350, -74.0030, "10014", "Bleecker Street"),
            H("Williamsburg", 40.7140, -73.9560, "11211", "Bedford Avenue"),
            H("Upper West Side", 40.7870, -73.9750, "10024", "West 82nd Street"),
            H("Harlem", 40.8110, -73.9460, "10027", "Malcolm X Boulevard"),
            H("SoHo", 40.7230, -74.0000, "10012", "Spring Street"),
            H("Park Slope", 40.6710, -73.9780, "11215", "7th Avenue"),
        ),
        ("apartment", "loft", "house"),
        (
            "a brownstone stoop",
            "skyline views",
            "a private roof deck",
            "cast-iron columns",
            "a sunny reading corner",
        ),
        4.2,
        0.003,
    ),
    "tokyo": Area(
        (
            H("Shibuya", 35.6620, 139.7040, "150-0002", "Dogenzaka"),
            H("Shimokitazawa", 35.6610, 139.6680, "155-0031", "Kitazawa"),
            H("Asakusa", 35.7120, 139.7930, "111-0032", "Asakusa"),
            H("Nakameguro", 35.6440, 139.6990, "153-0051", "Kamimeguro"),
            H("Yanaka", 35.7270, 139.7660, "110-0001", "Yanaka"),
            H("Koenji", 35.7050, 139.6490, "166-0002", "Koenji-kita"),
        ),
        ("apartment", "house", "guesthouse"),
        (
            "tatami rooms",
            "a quiet garden",
            "a deep soaking tub",
            "skyline views",
            "a station two minutes away",
        ),
        2.8,
        0.003,
    ),
    "santorini": Area(
        (
            H("Oia", 36.4605, 25.3790, "84702", "Nikolaou Nomikou", "Oia"),
            H("Fira", 36.4170, 25.4340, "84700", "Ypapantis", "Fira"),
            H("Imerovigli", 36.4320, 25.4250, "84700", "Imerovigli main path", "Imerovigli"),
            H("Pyrgos", 36.3830, 25.4500, "84701", "Pyrgos village lane", "Pyrgos"),
            H("Kamari", 36.3780, 25.4800, "84700", "Kamari seafront road", "Kamari"),
        ),
        ("villa", "apartment", "house", "cottage"),
        (
            "caldera views",
            "a cave pool",
            "a sunset terrace",
            "whitewashed arches",
            "an outdoor hot tub",
        ),
        3.6,
        0.0015,
    ),
    "maldives": Area(
        (
            H("Maafushi", 3.9430, 73.4900, "08090", "Maafushi harbour road", "Maafushi"),
            H("Thulusdhoo", 4.3740, 73.6500, "08100", "Thulusdhoo island road", "Thulusdhoo"),
            H("Dhiffushi", 4.4410, 73.7130, "08110", "Dhiffushi beach road", "Dhiffushi"),
        ),
        ("guesthouse", "villa", "bungalow"),
        (
            "a lagoon-view deck",
            "a beach a minute away",
            "snorkelling trips",
            "a sandy garden",
            "an ocean-view balcony",
        ),
        3.0,
        0.0006,
    ),
}

INDIAN_LANES = (
    "Church Road",
    "Market Road",
    "Temple Street",
    "Garden Lane",
    "Hill View Road",
    "Lake Road",
    "Old Mill Lane",
    "Station Road",
    "Mission Road",
    "School Lane",
)
ADJECTIVES = (
    "Sunny",
    "Quiet",
    "Airy",
    "Cosy",
    "Bright",
    "Light-filled",
    "Restful",
    "Charming",
    "Spacious",
    "Peaceful",
    "Breezy",
    "Stylish",
    "Calm",
    "Welcoming",
)
CLOSERS = (
    "a short walk from cafés and the local market",
    "set back from the main road, so nights are quiet",
    "close to the best viewpoints in {city}",
    "with easy parking and friendly neighbours",
    "an easy base for days out around {city}",
    "with a host who lives nearby and loves to share tips",
)
KIND = {
    "apartment": "flat",
    "house": "home",
    "villa": "villa",
    "cottage": "cottage",
    "cabin": "cabin",
    "bungalow": "bungalow",
    "guesthouse": "guest room",
    "haveli": "haveli",
    "loft": "loft",
    "farmhouse": "farm stay",
    "houseboat": "houseboat",
    "tent": "luxury tent",
}
FOREIGN_KIND = {"apartment": "apartment", "house": "house", "guesthouse": "guest room"}

# rupees per night before the destination's price factor
BASE_PRICE = {
    "apartment": 3400,
    "house": 5500,
    "villa": 11000,
    "cottage": 4500,
    "cabin": 4800,
    "bungalow": 8500,
    "guesthouse": 2300,
    "haveli": 8000,
    "loft": 6500,
    "farmhouse": 7000,
    "houseboat": 10000,
    "tent": 4200,
}
BEDROOMS = {
    "apartment": (1, 3),
    "house": (2, 4),
    "villa": (3, 5),
    "cottage": (1, 2),
    "cabin": (1, 2),
    "bungalow": (2, 4),
    "guesthouse": (1, 1),
    "haveli": (2, 5),
    "loft": (1, 2),
    "farmhouse": (3, 5),
    "houseboat": (1, 3),
    "tent": (1, 1),
}
TYPE_AMENITIES = {
    "villa": ("pool", "bbq", "garden", "free_parking"),
    "apartment": ("washer", "tv", "workspace"),
    "cabin": ("fireplace", "heating", "mountain_view"),
    "cottage": ("garden", "heating"),
    "houseboat": ("lake_access", "breakfast"),
    "tent": ("breakfast", "garden"),
    "haveli": ("breakfast", "ac"),
    "bungalow": ("garden", "free_parking"),
    "loft": ("workspace", "city_view", "washer"),
    "farmhouse": ("garden", "free_parking", "bbq"),
    "guesthouse": ("breakfast",),
    "house": ("kitchen", "washer", "free_parking"),
}
EXTRA_AMENITIES = ("kitchen", "tv", "workspace", "balcony", "crib", "co_alarm", "hot_tub", "gym")
TYPE_CATEGORIES = {
    "cabin": ("cabins",),
    "haveli": ("heritage",),
    "houseboat": ("houseboats",),
    "farmhouse": ("farms",),
    "tent": ("countryside",),
}
PETS_FRIENDLY = {"house", "villa", "farmhouse", "bungalow", "cottage"}


@dataclass(frozen=True)
class ExtraListing:
    spec: ListingSpec
    street_address: str
    postal_code: str


def _title(rng: random.Random, kind: str, hood: str, feature: str, used: set[str]) -> str:
    for _ in range(20):
        adj = rng.choice(ADJECTIVES)
        title = rng.choice(
            (
                f"{adj} {kind} in {hood}",
                f"{kind.capitalize()} with {feature} in {hood}",
                f"{adj} {kind} with {feature}",
                f"{hood} {kind} with {feature}",
            )
        )
        if title not in used and len(title) <= 120:
            used.add(title)
            return title
    title = f"{adj} {kind} in {hood} ({len(used)})"
    used.add(title)
    return title


def _build() -> list[ExtraListing]:
    rng = random.Random(SEED)
    used: set[str] = set()
    out: list[ExtraListing] = []
    for key, area in AREAS.items():
        dest = DESTINATIONS[key]
        india = dest.country == "India"
        count = PER_INDIAN_DESTINATION if india else PER_FOREIGN_DESTINATION
        for n in range(count):
            hood = area.hoods[n % len(area.hoods)]
            ptype = (
                area.types[n % len(area.types)] if n < len(area.types) else rng.choice(area.types)
            )
            kind = (KIND if india else {**KIND, **FOREIGN_KIND})[ptype]
            feature = rng.choice(area.features)
            low, high = BEDROOMS[ptype]
            bedrooms = rng.randint(low, high)
            if ptype == "apartment" and rng.random() < 0.15:
                bedrooms = 0  # studio
            place = "entire_home"
            if ptype == "guesthouse":
                place = "shared_room" if rng.random() < 0.1 else "private_room"
            elif ptype == "apartment" and rng.random() < 0.12:
                place = "private_room"
            beds = max(1, bedrooms + rng.randint(0, 1))
            guests = min(16, max(1, bedrooms) * 2 + rng.randint(0, 1))
            baths = max(1, bedrooms - rng.randint(0, 1)) if bedrooms else 1
            size = 1 + 0.18 * max(0, bedrooms - 1)
            price = BASE_PRICE[ptype] * area.price_factor * size * rng.uniform(0.8, 1.25)
            price = int(round(price, -2))
            if place != "entire_home":
                price = int(round(price * 0.6, -2))
            cleaning = (
                int(round(price * rng.uniform(0.06, 0.15), -2)) if place == "entire_home" else 0
            )
            pets = ptype in PETS_FRIENDLY and rng.random() < 0.3
            amenities = set(TYPE_AMENITIES[ptype]) | set(
                rng.sample(EXTRA_AMENITIES, rng.randint(1, 3))
            )
            if "pool" in feature or "hot tub" in feature:
                amenities.add("pool" if "pool" in feature else "hot_tub")
            categories = TYPE_CATEGORIES.get(ptype, ())
            if price >= 25000:
                categories = (*categories, "luxe")
            title = _title(rng, kind, hood.name, feature, used)
            city = hood.city or dest.city
            hook = (
                f"A {rng.choice(ADJECTIVES).lower()} {kind} in {hood.name} with {feature}, "
                + rng.choice(CLOSERS).format(city=city)
                + "."
            )
            spec = ListingSpec(
                dest=key,
                title=title,
                property_type=ptype,
                place_type=place,
                guests=guests,
                bedrooms=bedrooms,
                beds=beds,
                baths=baths,
                price=price,
                cleaning=cleaning,
                hook=hook,
                pets=pets,
                categories=tuple(categories),
                amenities=tuple(sorted(amenities)),
                city=city,
                lat=round(hood.lat + rng.uniform(-area.jitter, area.jitter), 5),
                lng=round(hood.lng + rng.uniform(-area.jitter, area.jitter), 5),
            )
            number = rng.randint(2, 180)
            if india:
                street = f"{number}, {rng.choice(INDIAN_LANES)}, {hood.name}"
            elif dest.country == "Japan":
                street = f"{hood.street} {rng.randint(1, 4)}-{rng.randint(1, 30)}-{number}"
            elif dest.country in ("France",):
                street = f"{number} {hood.street}"
            elif dest.country in ("United Arab Emirates", "Greece", "Maldives"):
                street = f"House {number}, {hood.street}"
            elif dest.country == "Indonesia":
                street = f"{hood.street} No. {number}"
            else:
                street = f"{number} {hood.street}"
            out.append(ExtraListing(spec, street, hood.postal))
    return out


EXTRA_LISTINGS: list[ExtraListing] = _build()
