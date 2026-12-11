# MyBnB: a vacation-rental marketplace (Airbnb clone)

Browse and search stays, see each listing's photos, map, reviews and full price breakdown, book a date
range with real availability checks, and manage your own listings as a host.

- **Live app:** https://mybnb-web.vercel.app
- **API docs (OpenAPI / Swagger):** https://mybnb-web.vercel.app/docs
- **Demo accounts** (password `demo1234`): `guest@demo.com` (has trips and saved homes) and
  `host@demo.com` (owns listings and receives reservations). The login dialog has one-click buttons for both.

> The API runs on a machine that sleeps when idle, so the first request after a quiet spell can take a few
> seconds.

## Features

| Area | What works |
| --- | --- |
| Browse | Home page rows grouped by state or country, photo carousels, "Guest favourite" badges, ratings, totals for the coming weekend |
| Search | Where / When / Who bar with destination suggestions, a two-month range calendar and a guest stepper; the compact pill when scrolled; a full-screen search dialog on phones |
| Filter | Price range, place type, bedrooms / beds / bathrooms, amenities, pets; all kept in the URL, so results can be shared and reloaded |
| Listing page | Photo grid and full gallery, host, amenities, availability calendar, reviews, map of the area, sticky booking card |
| Booking | Live quote (nights, cleaning fee, service fee, taxes), checkout page, idempotent booking creation, conflict check, confirmation and trip pages, free cancellation before check-in, reviews after checkout |
| Account | Sign up / log in / log out (cookie session), trips (upcoming and past), wishlists |
| Hosting | Listings table, reservations table, create / edit / delete a listing with a map location picker and photo upload (resized in the browser, stored on the API's volume) |
| Extras | Display currency picker (31 currencies), responsive layout from 375 px up, loading skeletons, error and not-found pages |

## Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | Next.js 16 (App Router, server components), React 19, TypeScript, Tailwind CSS v4, shadcn/ui, react-day-picker, Leaflet + OpenStreetMap, sonner |
| API client | `openapi-fetch` with types generated from the backend's OpenAPI schema (`npm run gen:api`) |
| Backend | Python 3.13, FastAPI, Pydantic v2, SQLAlchemy 2.0, Alembic |
| Database | SQLite (WAL mode) on a persistent volume |
| Auth | bcrypt password hashes, JWT in an httpOnly cookie |
| Tests and lint | pytest, Ruff, ESLint, Prettier, TypeScript strict mode |
| Hosting | Frontend on Vercel, API on Fly.io (Singapore) with a 1 GB volume for the database |

## Architecture

```mermaid
flowchart LR
    B[Browser] -->|pages| N[Next.js on Vercel]
    B -->|"/api/* (same origin)"| N
    N -->|"rewrite /api/* and server-side fetches"| F[FastAPI on Fly.io]
    F --> S[(SQLite on /data volume)]
    B -->|photos| U[Unsplash CDN]
    B -->|map tiles| O[OpenStreetMap]
```

- **One origin for the browser.** Next.js rewrites `/api/*` to the FastAPI service, so the session cookie is a
  first-party cookie on the Vercel domain and there is no CORS setup. Server components call the API directly
  and forward the cookie.
- **Backend layers:** `api/v1` (HTTP routes, request and response schemas) → `services` (business rules:
  pricing, availability, bookings, auth) → `repositories` (SQLAlchemy queries) → `models`. Errors are typed
  (`NotFound`, `Conflict`, ...) and returned as `{ "error": { "code", "message" } }`.
- **Pricing has one source of truth.** `services/pricing.py` computes the quote for the listing page, the
  checkout and the booking itself; the booking stores a snapshot of every line so later price or tax changes
  never alter past bookings.
- **Double bookings are prevented in the database transaction.** Booking creation runs under SQLite's
  `BEGIN IMMEDIATE`, re-checks overlap with half-open ranges `[check_in, check_out)` (so a checkout day can be
  someone else's check-in day), and honours an `Idempotency-Key` header so a retried request returns the
  same booking instead of creating a second one.
- **State in the URL.** Search, filters, dates and guests live in the query string; the frontend reads them on
  the server, so every results page and listing page is linkable.
- **Startup:** the API runs Alembic migrations and seeds the demo data if the database is empty.

### Repository layout

```text
backend/
  app/api/v1/        routes: auth, listings, bookings, host, wishlist, meta
  app/services/      pricing, bookings, listings, auth, wishlist
  app/repositories/  database queries
  app/models/        SQLAlchemy tables
  app/schemas/       Pydantic request/response models
  alembic/           migrations
  seed/              deterministic demo data (users, listings, bookings, reviews, tax rules, photos)
  scripts/           one-off tools (seed photo picker)
  tests/             pytest suite
frontend/
  src/app/           routes (/, /rooms/[id], /book/[id], /trips, /wishlists, /hosting/...)
  src/components/    layout, search, listing, rooms, trips, hosting, ui
  src/lib/           API client, money, dates, search-param helpers
  src/config/site.ts app name, backend URL, demo accounts
```

## Database schema

All money is stored as **integer paise** (1 INR = 100 paise), so no floating-point rounding ever touches a
price. Rates are stored as integers too (parts per million, basis points).

```mermaid
erDiagram
    users ||--o{ listings : hosts
    users ||--o{ bookings : "books as guest"
    users ||--o{ reviews : writes
    users ||--o{ wishlist_items : saves
    listings ||--o{ listing_photos : has
    listings ||--o{ bookings : receives
    listings ||--o{ reviews : receives
    listings ||--o{ wishlist_items : "saved in"
    listings }o--o{ amenities : "listing_amenities"
    listings }o--o{ categories : "listing_categories"
    bookings ||--o{ booking_taxes : "tax lines"
    bookings ||--o| reviews : "one review per stay"
    tax_rules ||--o{ booking_taxes : "applied as"

    users { int id PK
        string name
        string email UK
        string password_hash
        string avatar_url
        string bio }
    listings { int id PK
        int host_id FK
        string title
        text description
        string place_type
        string property_type
        int max_guests
        int bedrooms
        int beds
        int bathrooms
        bool pets_allowed
        int price_per_night "paise"
        int cleaning_fee "paise"
        string city
        string region
        string country
        float lat
        float lng
        datetime deleted_at "soft delete" }
    listing_photos { int id PK
        int listing_id FK
        string url
        int position "unique per listing"
        string alt
        string credit_name
        string credit_url }
    bookings { int id PK
        int listing_id FK
        int guest_id FK
        date check_in
        date check_out
        int adults
        int children
        int infants
        int pets
        int nightly_price "snapshot"
        int nights
        int cleaning_fee
        int service_fee
        int tax_total
        int total
        string status "confirmed or cancelled"
        string idempotency_key "unique per guest" }
    booking_taxes { int id PK
        int booking_id FK
        int tax_rule_id FK
        string name
        int amount_paise }
    reviews { int id PK
        int booking_id FK "unique"
        int listing_id FK
        int author_id FK
        int rating "1 to 5"
        text comment }
    wishlist_items { int user_id PK
        int listing_id PK }
    amenities { int id PK
        string code UK
        string name
        string icon
        string group }
    categories { int id PK
        string code UK
        string name
        string icon }
    tax_rules { int id PK
        string country
        string region
        string city
        string kind "percent or per unit, guest or bedroom night"
        int rate_ppm
        int amount_paise
        string base
        date effective_from
        date effective_to
        string source_url }
    currencies { string code PK
        string name
        string symbol
        int per_million_inr
        date rate_date }
```

Integrity lives in the schema, not only in Python: `CHECK` constraints on dates (`check_out > check_in`,
`nights` matches the dates), guest counts, ratings, coordinates, prices and tax-rule shape; unique constraints
on email, `(guest_id, idempotency_key)`, `(listing_id, position)` and one review per booking; indexes on
`(listing_id, check_in, check_out)` for availability and `(country, region, city)` for search. Every column,
constraint and index is declared in `backend/app/models/` and created by the Alembic migrations.

## API overview

Base path `/api/v1`. Full request and response schemas: [`/docs`](https://mybnb-web.vercel.app/docs).
🔒 = needs a session cookie; 🏠 = must also be the listing's host.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/auth/signup` | Create an account and start a session |
| POST | `/auth/login` | Log in (sets the httpOnly session cookie) |
| POST | `/auth/logout` | Clear the session |
| GET | `/auth/me` | The current user (401 when logged out) |
| GET | `/listings` | Search: `location`, `check_in`, `check_out`, `adults`, `children`, `infants`, `pets`, price range, place type, rooms, amenities, `page`; hides listings booked on those dates |
| GET | `/listings/{id}` | Listing details: photos, host, amenities, rating summary |
| GET | `/listings/{id}/availability` | Booked date ranges, for the calendars |
| GET | `/listings/{id}/quote` | Price breakdown for dates and guests |
| GET | `/listings/{id}/reviews` | Paginated reviews |
| POST | `/listings` 🔒 | Create a listing (the caller becomes the host) |
| PATCH | `/listings/{id}` 🔒🏠 | Edit a listing |
| DELETE | `/listings/{id}` 🔒🏠 | Soft-delete; 409 while it has upcoming stays |
| POST | `/bookings` 🔒 | Book; honours `Idempotency-Key`; 409 `BOOKING_CONFLICT` if the dates were taken |
| GET | `/bookings/{id}` 🔒 | A booking (its guest or the listing's host only) |
| POST | `/bookings/{id}/cancel` 🔒 | The guest cancels before check-in; dates are released at once |
| POST | `/bookings/{id}/review` 🔒 | The guest reviews a finished stay (one review per stay) |
| GET | `/me/trips` 🔒 | Upcoming, past and cancelled trips |
| GET | `/me/wishlist` 🔒 | Saved listings |
| PUT / DELETE | `/me/wishlist/{listing_id}` 🔒 | Save / unsave (idempotent) |
| POST | `/uploads` 🔒 | Upload a listing photo (JPEG/PNG/WebP, ≤ 4 MB, checked by content); returns its URL |
| GET | `/uploads/{name}` | Serve an uploaded photo (cached for a year; names are random) |
| GET | `/host/listings` 🔒 | The host's listings with upcoming-stay counts |
| GET | `/host/listings/{id}` 🔒 | One of the host's listings, with its private street address |
| GET | `/host/reservations` 🔒 | Bookings on the host's listings |
| GET | `/categories`, `/amenities`, `/destinations`, `/currencies` | Reference data |
| GET | `/health` | Health check used by Fly.io |

## Running locally

Requirements: Python 3.13 with [uv](https://docs.astral.sh/uv/), Node.js 22+.

```bash
# 1. API on http://localhost:8000
cd backend
cp .env.example .env          # set JWT_SECRET to a long random string
uv sync
uv run uvicorn app.main:app --reload --port 8000
# first start creates app.db, runs migrations and seeds the demo data

# 2. Web app on http://localhost:3000 (second terminal)
cd frontend
cp .env.example .env.local    # BACKEND_URL=http://localhost:8000
npm ci
npm run dev
```

Useful commands:

```bash
cd backend && uv run pytest && uv run ruff check .      # tests + lint
cd frontend && npm run lint && npm run build            # lint + production build
cd frontend && npm run gen:api                          # regenerate API types (API must be running)
cd backend && rm app.db* && uv run python -m seed.runner # rebuild the demo database from scratch
```

### API with Docker

```bash
cd backend
docker build -t mybnb-api .
docker run -p 8080:8080 -v mybnb-data:/data -e JWT_SECRET=<long-random-string> mybnb-api
# then run the frontend with BACKEND_URL=http://localhost:8080
```

The image keeps the database at `/data/app.db`, so mount a volume to keep data between runs.

### Deployment

- **API:** `fly deploy` from `backend/` (config in `backend/fly.toml`). Secrets: `fly secrets set JWT_SECRET=...`.
  One machine with the volume `staybnb_data` mounted at `/data`; a single uvicorn worker owns the SQLite file.
- **Older databases:** a database seeded before photos or Superhosts existed is brought up to date with
  `python -m seed.photos_sync` and `python -m seed.superhosts` (both only touch seeded data and are safe
  to run twice; on Fly: `fly ssh console -C "python -m seed.superhosts"`).
- **Web:** Vercel project with root directory `frontend` and the environment variable `BACKEND_URL` pointing
  at the API.

## Assumptions and decisions

- **Fees.** Price = nightly price × nights + the host's cleaning fee + a **service fee of 12% of the nightly
  subtotal** (rounded to the rupee) + taxes. The home page and results show the total for the stay, as the
  current Airbnb site does ("Prices include all fees").
- **Taxes are illustrative, not tax advice.** Tax rules for each seeded city (e.g. New York sales tax and hotel
  unit fee, Paris taxe de séjour with its surcharges, Dubai Tourism Dirham, Tokyo accommodation tax, Maldives T-GST and Green Tax, Bali hotel tax,
  Santorini climate fee) are modelled from public sources (each rule stores its `source_url`) with simplifying
  assumptions such as "every Dubai listing is Standard class". India listings use GST on accommodation by
  nightly price band. Applied taxes are snapshotted into `booking_taxes`.
- **Currency.** Every price is stored and charged in **INR**. The currency picker only changes how amounts are
  displayed, using reference rates from the European Central Bank dated 2026-12-10; foreign flat taxes were
  converted to INR with the same rates.
- **No real payments.** Checkout confirms the booking immediately; no card details are collected.
- **Auth.** Email and password with bcrypt; the session is a 7-day JWT in an httpOnly, SameSite=Lax cookie
  (Secure in production). One account can be both guest and host. As on Airbnb, a guest becomes a host through
  "Become a host": a step-by-step setup (address, map pin, property type, rooms, amenities, at least 3 photos,
  title, description, price) that publishes the first listing. Only then does "Switch to hosting" appear.
- **Private address.** Listings store a street address and PIN/postal code. Only the host sees them while
  editing (`GET /api/v1/host/listings/{id}`), and a guest sees them on their trip page after booking; the public
  listing page shows only the area on the map.
- **Cancellation.** Guests can cancel free of charge until the day before check-in; after that the stay can't
  be cancelled.
- **Soft delete.** Deleting a listing sets `deleted_at`; it disappears from search and the host's table, but
  past bookings and reviews keep pointing at it. Deleting is refused (409) while the listing has upcoming
  confirmed stays, because guests would lose their booking.
- **Badges are computed from reviews, never stored.** A listing is a *Guest favourite* at 4.9+ from 5+
  reviews; a host is a *Superhost* at 4.8+ across 10+ reviews of all their listings (Airbnb's rating bar;
  its stay-count and cancellation-rate rules are not modelled). Three seeded hosts, including
  `host@demo.com`, are Superhosts. Guests can review a stay once, after checkout.
- **Availability.** Stays are half-open ranges: the checkout day is free for the next guest's check-in.
- **Demo data.** A deterministic seed creates 18 users (12 hosts, 6 guests), 280 listings in 34 cities across 9
  countries, about 2,500 past and upcoming bookings and 1,600 reviews; listing ratings are averages of their
  reviews. The first 70 listings are written by hand (`seed/listings_data.py`); the other 210 are generated from
  hand-written neighbourhood data (`seed/more_listings_data.py`), each with a private street address. A database
  seeded before they existed gets them with `python -m seed.more_listings`.
- **Photos.** Listing photos are from [Unsplash](https://unsplash.com) and are shown from Unsplash's CDN, with
  the photographer credited on the photo and in [`docs/photo-credits.md`](docs/photo-credits.md), as the
  Unsplash API guidelines require. They show real places in each city and are not photos of the actual
  listings.
- **Brand.** "MyBnB" is an original name with an original house-pin logo, because Airbnb's name, logo and
  Cereal typeface are trademarked or licensed. The UI uses Nunito Sans, a free font close in feel to Cereal.
  The app name is set in one place (`frontend/src/config/site.ts`).
- **Scope.** Experiences and Services tabs, messages and account verification are shown as "coming soon"
  pages so the navigation matches the real site.
- **Photo uploads** are stored on the API's persistent volume (`/data/uploads`), not a cloud bucket: one
  machine serves them, and they survive restarts and deploys like the database.
- **Maps** use OpenStreetMap tiles through Leaflet (no API key).
