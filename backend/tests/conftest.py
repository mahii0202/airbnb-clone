"""Test setup: every test gets its own SQLite file, copied from one built by the real
Alembic migration (so the migration itself is exercised), and "today" is frozen."""

import os
import shutil
from datetime import date

os.environ.update(
    RUN_MIGRATIONS_ON_STARTUP="false",
    SEED_ON_STARTUP="false",
    COOKIE_SECURE="false",
    JWT_SECRET="test-secret-that-is-at-least-32-bytes-long",
)

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402

from app.core import clock  # noqa: E402
from app.core.db import build_engine, get_db  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.main import app, run_migrations  # noqa: E402
from app.models import Amenity, Category, Listing, ListingPhoto, TaxRule, User  # noqa: E402
from seed.reference import AMENITIES, CATEGORIES, TAX_RULES  # noqa: E402

TODAY = date(2026, 12, 11)
PASSWORD = "password123"


@pytest.fixture(autouse=True)
def frozen_today(monkeypatch):
    monkeypatch.setattr(clock, "today", lambda: TODAY)


@pytest.fixture(scope="session")
def template_db(tmp_path_factory):
    path = tmp_path_factory.mktemp("template") / "template.db"
    run_migrations(f"sqlite:///{path.as_posix()}")
    return path


@pytest.fixture
def engine(template_db, tmp_path):
    path = tmp_path / "test.db"
    shutil.copy(template_db, path)
    eng = build_engine(f"sqlite:///{path.as_posix()}")
    yield eng
    eng.dispose()


@pytest.fixture
def session_factory(engine):
    return sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


@pytest.fixture
def db(session_factory):
    with session_factory() as session:
        yield session


@pytest.fixture
def reference_data(db):
    db.add_all(Amenity(code=c, name=n, icon=i, group=g) for c, n, i, g in AMENITIES)
    db.add_all(Category(code=c, name=n, icon=i) for c, n, i in CATEGORIES)
    db.add_all(TaxRule(**rule) for rule in TAX_RULES)
    db.commit()


@pytest.fixture
def app_client(session_factory):
    def _get_db():
        with session_factory() as session:
            yield session

    app.dependency_overrides[get_db] = _get_db
    yield
    app.dependency_overrides.clear()


@pytest.fixture
def make_client(app_client):
    """make_client(user) -> a TestClient logged in as that user (or anonymous)."""
    clients = []

    def _make(user: User | None = None) -> TestClient:
        client = TestClient(app)
        clients.append(client)
        if user is not None:
            r = client.post("/api/v1/auth/login", json={"email": user.email, "password": PASSWORD})
            assert r.status_code == 200, r.text
        return client

    yield _make
    for client in clients:
        client.close()


_PASSWORD_HASH = hash_password(PASSWORD)


@pytest.fixture
def make_user(db):
    counter = iter(range(1, 1000))

    def _make(name: str = "Test User") -> User:
        n = next(counter)
        user = User(name=f"{name} {n}", email=f"user{n}@test.com", password_hash=_PASSWORD_HASH)
        db.add(user)
        db.commit()
        return user

    return _make


@pytest.fixture
def make_listing(db, reference_data):
    def _make(host: User, **overrides) -> Listing:
        fields = dict(
            title="Test villa by the sea",
            description="A lovely test listing with enough description text.",
            place_type="entire_home",
            property_type="villa",
            max_guests=4,
            bedrooms=2,
            beds=2,
            bathrooms=1,
            price_per_night=500_000,
            cleaning_fee=50_000,
            city="Goa",
            region="Goa",
            country="India",
            lat=15.5,
            lng=73.8,
        )
        fields.update(overrides)
        listing = Listing(host_id=host.id, **fields)
        listing.photos = [ListingPhoto(url="/seed/test.webp", position=0, alt="photo")]
        db.add(listing)
        db.commit()
        return listing

    return _make
