"""Photo uploads, stored on disk under UPLOAD_DIR (the Fly volume in production).

Files are checked by their first bytes, not by the name or Content-Type the browser sends,
and saved under a random name, so an upload can never overwrite another file or be served
as anything but an image.
"""

import secrets
from pathlib import Path

from app.core.config import get_settings
from app.core.errors import AppError

MAX_BYTES = 4 * 1024 * 1024  # the frontend resizes photos first, so real ones are far smaller
NAME_PATTERN = r"^[0-9a-f]{32}\.(jpg|png|webp)$"
MEDIA_TYPES = {"jpg": "image/jpeg", "png": "image/png", "webp": "image/webp"}


def sniff(head: bytes) -> str | None:
    """The image type from the file's magic bytes, or None if it isn't a supported image."""
    if head.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if head.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        return "webp"
    return None


def upload_dir() -> Path:
    return Path(get_settings().upload_dir)


def save(data: bytes) -> str:
    """Store the image and return its file name."""
    if len(data) > MAX_BYTES:
        raise AppError(413, "FILE_TOO_LARGE", "Photos can be at most 4 MB")
    ext = sniff(data[:12])
    if ext is None:
        raise AppError(415, "UNSUPPORTED_IMAGE", "Upload a JPEG, PNG or WebP photo")
    name = f"{secrets.token_hex(16)}.{ext}"
    folder = upload_dir()
    folder.mkdir(parents=True, exist_ok=True)
    (folder / name).write_bytes(data)
    return name
