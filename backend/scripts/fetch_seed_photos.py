"""Dev-only: choose seed photos from Unsplash and record them in backend/seed/photos.json.

Usage (from backend/):  uv run python scripts/fetch_seed_photos.py
Needs UNSPLASH_ACCESS_KEY in backend/.env. The key is never used by the running app.

For each of the 70 seed listings it picks 5 landscape photos:
  photo 1    a home of that property type ("villa pool", "wooden cabin", ...)
  photos 2-5 interiors (bedroom, living room, kitchen, bathroom, ...)
No photo is used twice.

Unsplash API guidelines, which this follows:
  - Images are hotlinked: the seed stores Unsplash image URLs, nothing is downloaded.
  - Each photo we use is reported once through its download_location endpoint.
  - Every photo is credited as "Photo by <name> on Unsplash" with links back.
  - Demo apps get 50 requests per hour, so the script uses about 40 searches, then
    reports photos as the hourly limit allows. It saves progress after every step and
    can be stopped and run again; it only does what's left.
"""

import json
import os
import sys
import time
from pathlib import Path

import httpx
from dotenv import load_dotenv

BACKEND = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND))

from app.core.config import get_settings  # noqa: E402
from seed.listings_data import LISTINGS  # noqa: E402

MANIFEST = BACKEND / "seed" / "photos.json"
CREDITS = BACKEND.parent / "docs" / "photo-credits.md"
API = "https://api.unsplash.com"
PHOTOS_PER_LISTING = 5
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
    "bungalow": "bungalow",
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
    """Fill in listings that have no photos yet. Saves after each destination."""
    used = {e["unsplash_id"] for entries in manifest.values() for e in entries}
    todo = [(i, s) for i, s in enumerate(LISTINGS, start=1) if str(i) not in manifest]
    if not todo:
        return

    interiors: list[dict] = []
    for query in INTERIOR_QUERIES:
        interiors.extend(api.search(query))
    interiors = [p for p in {p["id"]: p for p in interiors}.values() if p["id"] not in used]
    print(f"Interior pool: {len(interiors)} photos")

    heroes = HeroPicker(api, used)
    for index, spec in todo:
        pick = heroes.pick(spec.property_type)
        chosen = [pick] if pick else []
        for photo in interiors:
            if len(chosen) == PHOTOS_PER_LISTING:
                break
            if photo["id"] not in used and photo not in chosen:
                chosen.append(photo)
        used.update(p["id"] for p in chosen)
        manifest[str(index)] = [api.entry(p, spec.title) for p in chosen]
        save_manifest(manifest)
        print(f"{index:3d}/{len(LISTINGS)} {spec.title} ({len(chosen)} photos)", flush=True)


class HeroPicker:
    """Cover photos: one search per property type (a villa gets a villa), shared by all
    listings of that type. Destination searches mostly return landmarks, not homes."""

    def __init__(self, api: Unsplash, used: set[str]):
        self.api, self.used = api, used
        self.results: dict[str, list[dict]] = {}

    def pick(self, property_type: str) -> dict | None:
        if property_type not in self.results:
            words = TYPE_WORDS.get(property_type, property_type)
            self.results[property_type] = self.api.search(words)
        photo = next((p for p in self.results[property_type] if p["id"] not in self.used), None)
        if photo:
            self.used.add(photo["id"])
        return photo


def repick_heroes(api: Unsplash, manifest: dict) -> None:
    """Replace only each listing's cover photo, keeping its interior photos."""
    used = {e["unsplash_id"] for entries in manifest.values() for e in entries[1:]}
    heroes = HeroPicker(api, used)
    for index, spec in enumerate(LISTINGS, start=1):
        entries = manifest.get(str(index))
        if not entries:
            continue
        pick = heroes.pick(spec.property_type)
        if pick:
            entries[0] = api.entry(pick, spec.title)
    save_manifest(manifest)
    print(f"New cover photos for {len(manifest)} listings")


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
