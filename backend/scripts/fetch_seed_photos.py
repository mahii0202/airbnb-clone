"""Dev-only: choose seed photos from Unsplash and record them in backend/seed/photos.json.

Usage (from backend/):  uv run python scripts/fetch_seed_photos.py
Needs UNSPLASH_ACCESS_KEY in backend/.env. The key is never used by the running app.

For each seed listing (the first 70, then the extras) it picks 5 landscape photos:
  photo 1    a home of that property type ("villa pool", "wooden cabin", ...)
  photos 2-5 interiors (bedroom, living room, kitchen, bathroom, ...)
Every cover photo is unique. The first 70 listings never share a photo; the extras
reuse room photos, each in at most MAX_INTERIOR_USES listings (one more if the pool runs short).

Unsplash API guidelines, which this follows:
  - Images are hotlinked: the seed stores Unsplash image URLs, nothing is downloaded.
  - Each photo we use is reported once through its download_location endpoint.
  - Every photo is credited as "Photo by <name> on Unsplash" with links back.
  - Demo apps get 50 requests per hour, so the script searches as little as it can
    (about 40 searches per batch of listings), then reports photos as the hourly limit
    allows. It saves progress after every step and can be stopped and run again; it only
    does what's left.
"""

import json
import os
import re
import sys
import time
from pathlib import Path

import httpx
from dotenv import load_dotenv

BACKEND = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND))

from app.core.config import get_settings  # noqa: E402
from seed.listings_data import LISTINGS  # noqa: E402
from seed.more_listings_data import EXTRA_LISTINGS  # noqa: E402

MANIFEST = BACKEND / "seed" / "photos.json"
CREDITS = BACKEND.parent / "docs" / "photo-credits.md"
API = "https://api.unsplash.com"
PHOTOS_PER_LISTING = 5
MAX_INTERIOR_USES = 2
SPECS = [*LISTINGS, *(extra.spec for extra in EXTRA_LISTINGS)]
# Unsplash serves resized images on the fly from the same URL.
SIZE = "&w=1080&q=75&fit=crop&auto=format"

TYPE_WORDS = {
    "villa": "villa pool",
    "house": "house exterior",
    "cottage": "cottage",
    "cabin": "wooden cabin",
    "guesthouse": "guest house",
    "apartment": "apartment interior",
    "loft": "loft interior",
    "haveli": "haveli courtyard",
    "houseboat": "houseboat kerala",
    "tent": "glamping tent",
    "bungalow": "bungalow house garden",
    "farmhouse": "farmhouse",
}
INTERIOR_QUERIES = [
    "bedroom interior",
    "living room interior",
    "kitchen interior",
    "bathroom interior",
    "hotel room",
    "cozy bedroom",
    "dining room interior",
    "balcony view",
    "modern living room",
    "boutique hotel room",
]


# A cover must look like a place to stay. Unsplash's descriptions are machine-written
# ("baked bread", "a dock in the ocean"), so covers are checked against them.
HOME_WORDS = re.compile(
    r"house|home|cabin|cottage|villa|room|bed|living|kitchen|tent|dome|building|hut|bungalow|"
    r"apartment|interior|loft|pool|farm|boat|haveli|courtyard|terrace|balcony|porch|chalet|"
    r"mansion|hotel|patio",
    re.I,
)
NOT_HOME = re.compile(
    r"\b(bread|food|cake|dessert|basket|flowers?|petal\w*|ball|motorcycle|car|dock|person|"
    r"people|woman|man|child|dog|cat|restaurant|trailer|painting|rendering|drawing|sign)\b",
    re.I,
)
# Flats and lofts use an interior shot as their cover, so furniture counts as a home.
INTERIOR_WORDS = re.compile(r"sofa|couch|table|chair|dining|staircase|hallway|window", re.I)
WATER = re.compile(r"\b(ocean|sea|water|lagoon|dock|over-water)\b", re.I)


def good_cover(alt: str | None, property_type: str) -> bool:
    alt = alt or ""
    if property_type == "bungalow" and WATER.search(alt):
        return False  # "bungalow" searches return Maldives water villas
    homely = HOME_WORDS.search(alt) or (
        property_type in ("apartment", "loft") and INTERIOR_WORDS.search(alt)
    )
    return bool(homely) and not NOT_HOME.search(alt)


class RateLimited(Exception):
    pass


class Unsplash:
    def __init__(self, key: str, utm: str):
        self.utm = utm
        self.http = httpx.Client(
            base_url=API,
            timeout=60,
            headers={"Authorization": f"Client-ID {key}", "Accept-Version": "v1"},
        )

    def _get(self, path: str, **params) -> httpx.Response:
        r = self.http.get(path, params=params)
        if r.status_code in (403, 429) and r.headers.get("X-Ratelimit-Remaining") == "0":
            raise RateLimited
        r.raise_for_status()
        return r

    def search(self, query: str, page: int = 1) -> list[dict]:
        r = self._get(
            "/search/photos",
            query=query,
            page=page,
            per_page=30,
            orientation="landscape",
            content_filter="high",
        )
        return r.json()["results"]

    def track(self, download_location: str) -> None:
        """Tell Unsplash we used this photo (required by their API guidelines)."""
        self._get(download_location.removeprefix(API))

    def entry(self, photo: dict, title: str) -> dict:
        ref = f"utm_source={self.utm}&utm_medium=referral"
        return {
            "url": photo["urls"]["raw"] + SIZE,
            "alt": photo.get("alt_description") or title,
            "author": photo["user"]["name"],
            "author_url": f"{photo['user']['links']['html']}?{ref}",
            "source_url": f"{photo['links']['html']}?{ref}",
            "unsplash_id": photo["id"],
            "download_location": photo["links"]["download_location"],
            "tracked": False,
        }


def load_manifest() -> dict:
    return json.loads(MANIFEST.read_text("utf-8")) if MANIFEST.exists() else {}


def save_manifest(manifest: dict) -> None:
    MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", "utf-8")


def choose_photos(api: Unsplash, manifest: dict) -> None:
    """Fill in listings that have no photos yet. Saves after each listing."""
    todo = [(i, s) for i, s in enumerate(SPECS, start=1) if str(i) not in manifest]
    if not todo:
        return
    covers = {entries[0]["unsplash_id"] for entries in manifest.values() if entries}
    uses: dict[str, int] = {}
    for entries in manifest.values():
        for e in entries[1:]:
            uses[e["unsplash_id"]] = uses.get(e["unsplash_id"], 0) + 1

    # Room photos: what earlier listings use (reusable up to the cap) plus fresh searches.
    pool: dict[str, dict] = {}
    for entries in manifest.values():
        for e in entries[1:]:
            pool.setdefault(e["unsplash_id"], {**e, "tracked": True})  # reported once already
    pages = 1 if all(i <= len(LISTINGS) for i, _ in todo) else 2
    for query in INTERIOR_QUERIES:
        for page in range(1, pages + 1):
            for photo in api.search(query, page):
                if photo["id"] not in pool and photo["id"] not in covers:
                    pool[photo["id"]] = api.entry(photo, "")
    print(f"Room photo pool: {len(pool)} photos")

    heroes = HeroPicker(api, covers | set(pool))
    for index, spec in todo:
        limit = 1 if index <= len(LISTINGS) else MAX_INTERIOR_USES
        pick = heroes.pick(spec.property_type)
        chosen = [api.entry(pick, spec.title)] if pick else []
        # Least-used room photos first, so reuse is spread evenly. If the pool runs short,
        # allow one more use rather than leave the listing with too few photos.
        for cap in (limit, limit + 1):
            for uid, entry in sorted(pool.items(), key=lambda kv: uses.get(kv[0], 0)):
                if len(chosen) == PHOTOS_PER_LISTING:
                    break
                if uses.get(uid, 0) < cap and uid not in {c["unsplash_id"] for c in chosen}:
                    uses[uid] = uses.get(uid, 0) + 1
                    chosen.append({**entry, "alt": entry["alt"] or spec.title})
                    entry["tracked"] = True  # later copies never report it again
        manifest[str(index)] = chosen
        save_manifest(manifest)
        print(f"{index:3d}/{len(SPECS)} {spec.title} ({len(chosen)} photos)", flush=True)


class HeroPicker:
    """Cover photos: one search per property type (a villa gets a villa), shared by all
    listings of that type. Destination searches mostly return landmarks, not homes."""

    def __init__(self, api: Unsplash, used: set[str]):
        self.api, self.used = api, used
        self.results: dict[str, list[dict]] = {}
        self.pages: dict[str, int] = {}

    def pick(self, property_type: str) -> dict | None:
        words = TYPE_WORDS.get(property_type, property_type)
        while True:
            results = self.results.setdefault(property_type, [])
            photo = next(
                (
                    p
                    for p in results
                    if p["id"] not in self.used
                    and good_cover(p.get("alt_description"), property_type)
                ),
                None,
            )
            if photo:
                self.used.add(photo["id"])
                return photo
            page = self.pages.get(property_type, 0) + 1
            if page > 5:
                return None
            self.pages[property_type] = page
            more = self.api.search(words, page)
            if not more:
                return None
            results.extend(more)


def repick_heroes(api: Unsplash, manifest: dict) -> None:
    """Replace only each listing's cover photo, keeping its interior photos."""
    used = {e["unsplash_id"] for entries in manifest.values() for e in entries[1:]}
    heroes = HeroPicker(api, used)
    for index, spec in enumerate(SPECS, start=1):
        entries = manifest.get(str(index))
        if not entries:
            continue
        pick = heroes.pick(spec.property_type)
        if pick:
            entries[0] = api.entry(pick, spec.title)
    save_manifest(manifest)
    print(f"New cover photos for {len(manifest)} listings")


def fix_covers(api: Unsplash, manifest: dict) -> None:
    """Replace extra listings' covers that don't look like a place to stay."""
    used = {e["unsplash_id"] for entries in manifest.values() for e in entries}
    heroes = HeroPicker(api, used)
    fixed = 0
    for index, spec in enumerate(SPECS, start=1):
        entries = manifest.get(str(index))
        if index <= len(LISTINGS) or not entries:
            continue
        if good_cover(entries[0].get("alt"), spec.property_type):
            continue
        pick = heroes.pick(spec.property_type)
        if pick:
            print(f"{index:3d} {entries[0]['alt'][:40]!r} -> {pick.get('alt_description')!r}")
            entries[0] = api.entry(pick, spec.title)
            fixed += 1
            save_manifest(manifest)
    print(f"Replaced {fixed} cover photos")


def track_usage(api: Unsplash, manifest: dict, wait: bool) -> int:
    """Report each chosen photo once. Returns how many are still unreported."""
    pending = [e for entries in manifest.values() for e in entries if not e["tracked"]]
    for n, entry in enumerate(pending, start=1):
        while True:
            try:
                api.track(entry["download_location"])
                break
            except RateLimited:
                save_manifest(manifest)
                if not wait:
                    return len(pending) - n + 1
                print("  hourly limit reached, waiting 10 minutes", flush=True)
                time.sleep(600)
        entry["tracked"] = True
        if n % 10 == 0:
            save_manifest(manifest)
            print(f"  reported {n}/{len(pending)}", flush=True)
    save_manifest(manifest)
    return 0


def write_credits(manifest: dict) -> None:
    lines = [
        "# Photo credits",
        "",
        "Listing photos are from [Unsplash](https://unsplash.com), used under the",
        "[Unsplash License](https://unsplash.com/license) and shown from Unsplash's servers.",
        "",
        "| Listing | Photographer | Photo |",
        "|---|---|---|",
    ]
    for index, entries in manifest.items():
        lines.extend(
            f"| {index} | [{e['author']}]({e['author_url']}) | [Unsplash]({e['source_url']}) |"
            for e in entries
        )
    CREDITS.parent.mkdir(exist_ok=True)
    CREDITS.write_text("\n".join(lines) + "\n", "utf-8")


def main() -> None:
    load_dotenv(BACKEND / ".env")
    key = os.environ.get("UNSPLASH_ACCESS_KEY", "").strip()
    if not key:
        sys.exit("Set UNSPLASH_ACCESS_KEY in backend/.env first.")
    api = Unsplash(key, utm=get_settings().app_name.lower())
    manifest = load_manifest()
    try:
        if "--repick-heroes" in sys.argv:
            repick_heroes(api, manifest)
        if "--fix-covers" in sys.argv:
            fix_covers(api, manifest)
        choose_photos(api, manifest)
    except RateLimited:
        save_manifest(manifest)
        sys.exit("Hourly request limit reached while searching. Run again in an hour.")
    write_credits(manifest)
    left = track_usage(api, manifest, wait="--no-wait" not in sys.argv)
    total = sum(len(v) for v in manifest.values())
    print(f"{total} photos chosen for {len(manifest)} listings; {left} still to report.")


if __name__ == "__main__":
    main()
