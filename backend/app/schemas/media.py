"""Pydantic schemas and shared media URL validation helpers."""
from datetime import datetime
import re

from pydantic import BaseModel, ConfigDict, HttpUrl

# Matches relative paths returned by POST /api/v1/media (e.g. "/api/v1/media/<uuid>").
UPLOADED_MEDIA_PATH_RE = re.compile(
    r"^/api/v1/media/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$",
    re.IGNORECASE,
)


def validate_media_location(value: str | None) -> str | None:
    """Allow either a public http(s) URL or a verified internal /api/v1/media/{uuid} path.

    Rejects unsafe schemes (like javascript: or ftp:) and malformed strings with a
    Pydantic ValidationError, preserving existing security and regression contracts.
    """
    if not value:
        return None
    trimmed = value.strip()
    if not trimmed:
        return None
    if UPLOADED_MEDIA_PATH_RE.fullmatch(trimmed):
        return trimmed
    return str(HttpUrl(trimmed))


class MediaUploadOut(BaseModel):
    """Metadata returned immediately after a photo is uploaded to POST /api/v1/media."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    url: str
    content_type: str
    size_bytes: int
    created_at: datetime
