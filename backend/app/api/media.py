"""REST API endpoints for uploading and serving device/camera-roll photos.

Provides a zero-cost, cloud-persistent upload flow:
1. Authenticated users POST an image file (JPEG, PNG, WebP, or GIF) to /api/v1/media.
2. The server verifies real image magic bytes (preventing HTML/SVG XSS spoofing),
   enforces a 2 MB size cap, and saves the bytes in the `media_assets` table.
3. The server returns a short relative path (`/api/v1/media/<uuid>`) that fits cleanly
   into User.avatar_url, Post.image_url, and Recipe.image_url without requiring S3.
"""
from fastapi import APIRouter, File, HTTPException, Response, UploadFile, status

from app.api.deps import CurrentUser, DbSession
from app.models.media import MediaAsset
from app.schemas.media import MediaUploadOut

router = APIRouter(prefix="/api/v1/media", tags=["media"])

# Maximum uploaded photo size (2 MB). Browser-compressed camera-roll photos are typically ~100-250 KB.
MAX_UPLOAD_BYTES = 2 * 1024 * 1024


def _detect_image_content_type(raw: bytes) -> str | None:
    """Inspect leading file magic bytes to verify genuine image content.

    Relying on magic bytes rather than the client's Content-Type header prevents
    malicious HTML/SVG/script payloads from being uploaded under a spoofed image type.
    """
    if raw.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if raw.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if raw.startswith((b"GIF87a", b"GIF89a")):
        return "image/gif"
    if len(raw) >= 12 and raw[:4] == b"RIFF" and raw[8:12] == b"WEBP":
        return "image/webp"
    return None


@router.post("", response_model=MediaUploadOut, status_code=status.HTTP_201_CREATED)
async def upload_media(
    user: CurrentUser,
    db: DbSession,
    file: UploadFile = File(...),
):
    """Upload a photo from the user's device or camera roll into persistent DB storage."""
    # Read at most MAX_UPLOAD_BYTES + 1 so oversized uploads fail fast without exhausting RAM.
    raw = await file.read(MAX_UPLOAD_BYTES + 1)
    if not raw:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    if len(raw) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail="Image must be 2 MB or smaller",
        )

    detected_type = _detect_image_content_type(raw)
    if detected_type is None:
        raise HTTPException(
            status_code=415,
            detail="Unsupported file type. Upload a JPEG, PNG, WebP, or GIF image.",
        )

    asset = MediaAsset(
        owner_id=user.id,
        content_type=detected_type,
        data=raw,
        size_bytes=len(raw),
    )
    db.add(asset)
    db.commit()
    db.refresh(asset)

    return MediaUploadOut(
        id=asset.id,
        url=f"/api/v1/media/{asset.id}",
        content_type=asset.content_type,
        size_bytes=asset.size_bytes,
        created_at=asset.created_at,
    )


@router.get("/{media_id}")
def get_media(media_id: str, db: DbSession):
    """Serve an uploaded photo publicly by UUID with immutable caching and nosniff hardening."""
    asset = db.get(MediaAsset, media_id)
    if asset is None:
        raise HTTPException(status_code=404, detail="Media asset not found")

    return Response(
        content=asset.data,
        media_type=asset.content_type,
        headers={
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
        },
    )
