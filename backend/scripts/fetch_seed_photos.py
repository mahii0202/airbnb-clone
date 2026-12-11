"""Dev-only: download seed photos from Pixabay once and commit them as WebP files.

Usage (from backend/):  uv run python scripts/fetch_seed_photos.py
Needs PIXABAY_API_KEY in backend/.env. The key is never used by the running app.

For each of the 70 seed listings it saves 5 landscape photos:
  photo 1    matches the property type and destination ("villa goa beach")
  photos 2-5 interiors and details (bedroom, living room, kitchen, bathroom, view)
No photo is used twice. Photos are resized to 1080 px wide WebP in
frontend/public/seed/, and credits are written to backend/seed/photos.json
(read by the seed) and frontend/public/seed/CREDITS.md.

Pixabay API terms: images must be downloaded and served from our own server (no
hotlinking), and requests are limited to 100 per 60 seconds. Images are free to use
under the Pixabay Content License; we still credit each photographer.
"""

import io
import json
import os
import sys
import time
from pathlib import Path

import httpx
from dotenv import load_dotenv
from PIL import Image

BACKEND = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND))

from seed.listings_data import DESTINATIONS, LISTINGS  # noqa: E402

OUT_DIR = BACKEND.parent / "frontend" / "public" / "seed"
MANIFEST = BACKEND / "seed" / "photos.json"
CREDITS = OUT_DIR / "CREDITS.md"
API = "https://pixabay.com/api/"
WIDTH = 1080
PHOTOS_PER_LISTING = 5

TYPE_WORDS = {
    "villa": "villa pool",
    "house": "house",
    "cottage": "cottage",
    "cabin": "wooden cabin",
    "guesthouse": "guest house",
    "apartment": "apartment",
    "loft": "loft",
    "haveli": "haveli",
    "houseboat": "houseboat",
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
    "balcony view",
    "dining room interior",
    "cozy interior",
]


class Pixabay:
    def __init__(self, key: str):
        self.key = key
        self.http = httpx.Client(timeout=60)

    def search(self, query: str, page: int = 1, per_page: int = 50) -> list[dict]:
        params = {
            "key": self.key,
            "q": query[:100],
            "image_type": "photo",
            "orientation": "horizontal",
            "safesearch": "true",
            "min_width": WIDTH,
            "per_page": per_page,
            "page": page,
        }
        r = self.http.get(API, params=params)
        if r.status_code == 429:
            time.sleep(61)  # rate limit window is 60 seconds
            return self.search(query, page, per_page)
        if r.status_code == 400 and "page" in r.text.lower():
            return []  # asked for a page past the last result
        r.raise_for_status()
        time.sleep(0.7)  # stays under 100 requests per minute
        return r.json().get("hits", [])

    def download_webp(self, hit: dict, path: Path) -> bool:
        """Save the photo as WebP. Returns False if it still fails after a few tries.

        Pixabay's image server rate-limits separately from the API, so downloads are slow
        and back off for minutes after a 429. Files already on disk are kept, so the script
        can be stopped and run again.
        """
        if path.exists():
            return True
        for attempt in range(4):
            try:
                r = self.http.get(hit["largeImageURL"], follow_redirects=True)
                if r.status_code == 429:
                    wait = 120 * 2**attempt
                    print(f"  rate limited, waiting {wait} s")
                    time.sleep(wait)
                    continue
                r.raise_for_status()
                image = Image.open(io.BytesIO(r.content)).convert("RGB")
            except (httpx.HTTPError, OSError) as exc:
                print(f"  retry {attempt + 1} for photo {hit['id']}: {exc}")
                time.sleep(10)
                continue
            height = round(image.height * WIDTH / image.width)
            image.resize((WIDTH, height), Image.LANCZOS).save(path, "WEBP", quality=78, method=6)
            time.sleep(3)
            return True
        return False


def credit(hit: dict, filename: str, title: str) -> dict:
    return {
        "file": filename,
        "alt": title,
        "author": hit["user"],
        "author_url": f"https://pixabay.com/users/{hit['user']}-{hit['user_id']}/",
        "source_url": hit["pageURL"],
    }


def main() -> None:
    load_dotenv(BACKEND / ".env")
    key = os.environ.get("PIXABAY_API_KEY", "").strip()
    if not key:
        sys.exit("Set PIXABAY_API_KEY in backend/.env first.")
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    api = Pixabay(key)
    used: set[int] = set()
    manifest: dict[str, list[dict]] = {}

    # One shared pool of interior shots, so each listing gets different ones.
    interiors: list[dict] = []
    for query in INTERIOR_QUERIES:
        for page in (1, 2):
            interiors.extend(api.search(query, page))
    interiors = list({h["id"]: h for h in interiors}.values())
    print(f"Interior pool: {len(interiors)} photos")

    for index, spec in enumerate(LISTINGS, start=1):
        dest = DESTINATIONS[spec.dest]
        type_words = TYPE_WORDS.get(spec.property_type, spec.property_type)
        hero = None
        # Most specific first, then broader searches until something unused turns up.
        for query in (f"{type_words} {dest.photo_hint}", dest.photo_hint, type_words):
            hero = next((h for h in api.search(query, per_page=30) if h["id"] not in used), None)
            if hero:
                break
        candidates = ([hero] if hero else []) + interiors
        entries = []
        for hit in candidates:
            if len(entries) == PHOTOS_PER_LISTING:
                break
            if hit["id"] in used:
                continue
            used.add(hit["id"])
            filename = f"listing-{index:03d}-{len(entries) + 1}.webp"
            if api.download_webp(hit, OUT_DIR / filename):
                entries.append(credit(hit, filename, spec.title))
        manifest[str(index)] = entries
        print(f"{index:3d}/{len(LISTINGS)} {spec.title} ({len(entries)} photos)", flush=True)

    MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", "utf-8")
    lines = [
        "# Photo credits",
        "",
        "Listing photos are from [Pixabay](https://pixabay.com), used under the",
        "[Pixabay Content License](https://pixabay.com/service/license-summary/).",
        "",
        "| File | Photographer | Source |",
        "|---|---|---|",
    ]
    for entries in manifest.values():
        lines.extend(
            f"| {e['file']} | [{e['author']}]({e['author_url']}) | [Pixabay]({e['source_url']}) |"
            for e in entries
        )
    CREDITS.write_text("\n".join(lines) + "\n", "utf-8")
    print(f"Saved {sum(len(v) for v in manifest.values())} photos to {OUT_DIR}")


if __name__ == "__main__":
    main()
