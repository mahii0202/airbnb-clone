"""Dev-only: download seed photos from Pexels once and commit them as WebP files.

Usage (from backend/):  uv run python scripts/fetch_pexels_photos.py
Needs PEXELS_API_KEY in backend/.env. The key is never used by the running app.

For each of the 70 seed listings it saves 5 landscape photos:
  photo 1   matches the property type and destination ("villa goa beach")
  photos 2-5 interiors and details (bedroom, living room, kitchen, bathroom, view)
No photo is used twice. Photos are resized to 1080 px wide WebP in
frontend/public/seed/, and credits are written to backend/seed/photos.json
(read by the seed) and frontend/public/seed/CREDITS.md.

Pexels API terms: show "Photos provided by Pexels" and credit photographers.
Rate limit is 200 requests/hour; this script makes well under 100.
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
API = "https://api.pexels.com/v1/search"
WIDTH = 1080
PHOTOS_PER_LISTING = 5

TYPE_WORDS = {
    "villa": "villa pool",
    "house": "house exterior",
    "cottage": "cottage",
    "cabin": "wooden cabin",
    "guesthouse": "guesthouse",
    "apartment": "apartment building",
    "loft": "loft interior",
    "haveli": "haveli courtyard",
    "houseboat": "houseboat kerala",
    "tent": "glamping tent",
    "bungalow": "bungalow",
    "farmhouse": "farmhouse",
}
INTERIOR_QUERIES = [
    "cozy bedroom interior",
    "bright living room interior",
    "modern kitchen interior",
    "hotel bathroom interior",
    "balcony view",
    "rustic bedroom",
    "boho living room",
    "dining table interior",
]


def search(client: httpx.Client, query: str, page: int = 1, per_page: int = 40) -> list[dict]:
    r = client.get(
        API,
        params={"query": query, "orientation": "landscape", "per_page": per_page, "page": page},
    )
    if r.status_code == 429:
        sys.exit("Pexels rate limit reached; wait an hour and run again.")
    r.raise_for_status()
    time.sleep(0.4)  # stay polite
    return r.json().get("photos", [])


def save_webp(client: httpx.Client, photo: dict, path: Path) -> None:
    data = client.get(photo["src"]["large2x"], timeout=60).content
    image = Image.open(io.BytesIO(data)).convert("RGB")
    height = round(image.height * WIDTH / image.width)
    image.resize((WIDTH, height), Image.LANCZOS).save(path, "WEBP", quality=78, method=6)


def main() -> None:
    load_dotenv(BACKEND / ".env")
    key = os.environ.get("PEXELS_API_KEY", "").strip()
    if not key:
        sys.exit("Set PEXELS_API_KEY in backend/.env first.")
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    used: set[int] = set()
    manifest: dict[str, list[dict]] = {}

    with httpx.Client(headers={"Authorization": key}, timeout=30) as client:
        # One shared pool of interior shots, so each listing gets different ones.
        interiors: list[dict] = []
        for query in INTERIOR_QUERIES:
            for page in (1, 2):
                interiors.extend(search(client, query, page, per_page=40))
        interiors = list({p["id"]: p for p in interiors}.values())

        for index, spec in enumerate(LISTINGS, start=1):
            dest = DESTINATIONS[spec.dest]
            query = f"{TYPE_WORDS.get(spec.property_type, spec.property_type)} {dest.photo_hint}"
            candidates = search(client, query, per_page=30) or search(client, dest.photo_hint)
            hero = next((p for p in candidates if p["id"] not in used), None)
            chosen = [hero] if hero else []
            for photo in interiors:
                if len(chosen) == PHOTOS_PER_LISTING:
                    break
                if photo["id"] not in used and photo not in chosen:
                    chosen.append(photo)
            entries = []
            for position, photo in enumerate(chosen):
                used.add(photo["id"])
                filename = f"listing-{index:03d}-{position + 1}.webp"
                save_webp(client, photo, OUT_DIR / filename)
                entries.append(
                    {
                        "file": filename,
                        "alt": photo.get("alt") or spec.title,
                        "photographer": photo["photographer"],
                        "photographer_url": photo["photographer_url"],
                        "pexels_url": photo["url"],
                    }
                )
            manifest[str(index)] = entries
            print(f"{index:3d}/{len(LISTINGS)} {spec.title} ({len(entries)} photos)")

    MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", "utf-8")
    lines = [
        "# Photo credits",
        "",
        "All listing photos are from [Pexels](https://www.pexels.com) under the Pexels license.",
        "",
        "| File | Photographer | Source |",
        "|---|---|---|",
    ]
    for entries in manifest.values():
        for e in entries:
            lines.append(
                f"| {e['file']} | [{e['photographer']}]({e['photographer_url']}) "
                f"| [Pexels]({e['pexels_url']}) |"
            )
    CREDITS.write_text("\n".join(lines) + "\n", "utf-8")
    print(f"Saved {sum(len(v) for v in manifest.values())} photos to {OUT_DIR}")


if __name__ == "__main__":
    main()
