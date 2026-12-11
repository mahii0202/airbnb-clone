import pytest

from app.core.config import get_settings
from app.services import uploads

PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64
WEBP = b"RIFF\x24\x00\x00\x00WEBPVP8 " + b"\x00" * 64


@pytest.fixture(autouse=True)
def upload_dir(tmp_path, monkeypatch):
    folder = tmp_path / "uploads"  # tmp_path also holds the test database
    folder.mkdir()
    monkeypatch.setattr(get_settings(), "upload_dir", str(folder))
    return folder


@pytest.mark.parametrize(
    ("data", "ext"), [(PNG, "png"), (WEBP, "webp"), (b"\xff\xd8\xff" + b"0" * 9, "jpg")]
)
def test_upload_and_fetch(make_user, make_client, upload_dir, data, ext):
    client = make_client(make_user())
    r = client.post("/api/v1/uploads", files={"file": ("x.bin", data, "application/octet-stream")})
    assert r.status_code == 201
    url = r.json()["url"]
    assert url.startswith("/api/v1/uploads/") and url.endswith(f".{ext}")
    assert len(list(upload_dir.iterdir())) == 1

    photo = client.get(url)
    assert photo.status_code == 200 and photo.content == data
    assert photo.headers["content-type"] == uploads.MEDIA_TYPES[ext]


def test_rejects_non_images_and_big_files(make_user, make_client, upload_dir, monkeypatch):
    client = make_client(make_user())
    fake = client.post(
        "/api/v1/uploads", files={"file": ("x.png", b"<svg onload=alert(1)>", "image/png")}
    )
    assert fake.status_code == 415 and fake.json()["error"]["code"] == "UNSUPPORTED_IMAGE"

    monkeypatch.setattr(uploads, "MAX_BYTES", 32)
    big = client.post("/api/v1/uploads", files={"file": ("x.png", PNG, "image/png")})
    assert big.status_code == 413 and big.json()["error"]["code"] == "FILE_TOO_LARGE"
    assert list(upload_dir.iterdir()) == []


def test_upload_needs_login_and_names_are_checked(make_client):
    client = make_client()
    assert (
        client.post("/api/v1/uploads", files={"file": ("x.png", PNG, "image/png")}).status_code
        == 401
    )
    assert client.get("/api/v1/uploads/..%2F..%2Fapp.db").status_code in (404, 422)
    assert client.get("/api/v1/uploads/notes.txt").status_code == 422
    assert client.get(f"/api/v1/uploads/{'a' * 32}.png").status_code == 404
