from typing import Annotated

from fastapi import APIRouter, File, Path, UploadFile, status
from fastapi.responses import FileResponse
from pydantic import BaseModel

from app.api.deps import CurrentUser
from app.core.errors import NotFound
from app.services import uploads as upload_service

router = APIRouter(prefix="/uploads", tags=["uploads"])


class UploadOut(BaseModel):
    url: str


@router.post("", response_model=UploadOut, status_code=status.HTTP_201_CREATED)
async def upload_photo(file: Annotated[UploadFile, File()], _: CurrentUser):
    """Upload a listing photo (JPEG, PNG or WebP, up to 4 MB). Returns the URL to put in
    the listing's photos. 413 FILE_TOO_LARGE, 415 UNSUPPORTED_IMAGE."""
    data = await file.read(upload_service.MAX_BYTES + 1)
    name = upload_service.save(data)
    return UploadOut(url=f"/api/v1/uploads/{name}")


@router.get("/{name}", response_class=FileResponse)
def get_photo(name: Annotated[str, Path(pattern=upload_service.NAME_PATTERN)]):
    path = upload_service.upload_dir() / name
    if not path.is_file():
        raise NotFound("Photo")
    return FileResponse(
        path,
        media_type=upload_service.MEDIA_TYPES[name.rsplit(".", 1)[1]],
        # Names are random and files never change, so browsers can keep them for a year.
        headers={"Cache-Control": "public, max-age=31536000, immutable"},
    )
