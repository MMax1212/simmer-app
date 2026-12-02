"""Database model for storing user-uploaded photos (avatars, dishes, recipes).

Storing compressed image bytes in the relational database (instead of ephemeral
container local disk) guarantees uploaded photos persist across free cloud
hosting restarts and redeploys without requiring paid external object storage.
"""
from datetime import datetime, timezone
import uuid

from sqlalchemy import DateTime, ForeignKey, Integer, LargeBinary, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class MediaAsset(Base):
    """Represents a validated, database-backed image asset served at /api/v1/media/{id}."""

    __tablename__ = "media_assets"

    # Random UUID primary key prevents sequential enumeration of uploaded files.
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))

    # Track the uploader; cascade delete removes their uploaded assets if account is deleted.
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)

    # Verified MIME content type (e.g. "image/jpeg", "image/png", "image/webp", "image/gif").
    content_type: Mapped[str] = mapped_column(String(50), nullable=False)

    # Raw binary bytes of the compressed image file.
    data: Mapped[bytes] = mapped_column(LargeBinary, nullable=False)

    # Byte count stored for quick metadata inspection without loading BLOB bytes.
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
