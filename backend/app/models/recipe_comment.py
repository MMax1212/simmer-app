from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class RecipeComment(Base):
    """Stores discussion comments and cooking tips authored under recipes.

    Indexed by recipe_id and created_at for performant chronological thread queries.
    Cascade deletion cleans up comments if the parent recipe or commenting user is deleted.
    """

    __tablename__ = "recipe_comments"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    recipe_id: Mapped[int] = mapped_column(
        ForeignKey("recipes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
        index=True,
    )

    # Relationships
    user: Mapped["User"] = relationship(back_populates="recipe_comments")  # noqa: F821
    recipe: Mapped["Recipe"] = relationship(back_populates="comments")  # noqa: F821
