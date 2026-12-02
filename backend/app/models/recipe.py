from datetime import datetime, timezone

from sqlalchemy import DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint, Column, Table 
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

# --- US2.1 (Task 1.1): Many to Many Association Table ---
recipe_tags = Table(
    "recipe_tags",
    Base.metadata,
    Column("recipe_id", Integer, ForeignKey("recipes.id", ondelete="CASCADE"), primary_key=True),
    Column("tag_id", Integer, ForeignKey("tags.id", ondelete="CASCADE"), primary_key=True)
)

# --- US1.4: Recipe Creation & Saving (Core Recipe Model) ---
class Recipe(Base):
    __tablename__ = "recipes"

    id: Mapped[int] = mapped_column(primary_key=True)
    author_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    title: Mapped[str] = mapped_column(String(150), index=True)
    description: Mapped[str | None] = mapped_column(Text)
    cuisine: Mapped[str | None] = mapped_column(String(50))
    meal_type: Mapped[str | None] = mapped_column(String(50))
    difficulty: Mapped[str] = mapped_column(String(20), default="medium")
    image_url: Mapped[str | None] = mapped_column(String(255))
    prep_time_mins: Mapped[int] = mapped_column(Integer, default=0)
    cook_time_mins: Mapped[int] = mapped_column(Integer, default=0)
    servings: Mapped[int] = mapped_column(Integer, default=1)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc)
    )
    owner: Mapped["User"] = relationship(back_populates="recipes")  # noqa: F821
    ingredients: Mapped[list["Ingredient"]] = relationship(
        back_populates="recipe", cascade="all, delete-orphan", order_by="Ingredient.position"
    )
    steps: Mapped[list["RecipeStep"]] = relationship(
        back_populates="recipe", cascade="all, delete-orphan", order_by="RecipeStep.step_number"
    )
    completed_logs: Mapped[list["CompletedRecipe"]] = relationship(  # noqa: F821
        back_populates="recipe", cascade="all, delete-orphan"
    )
    # --- US3.1: Community Food Posts linked to this recipe ---
    posts: Mapped[list["Post"]] = relationship(  # noqa: F821
        "Post", back_populates="recipe"
    )

    # US2.4: Removing a tool from this collection also deletes its stored row.
    tool_rows: Mapped[list["RecipeTool"]] = relationship(back_populates="recipe", cascade="all, delete-orphan", order_by="RecipeTool.id")

    # --- US3.1: Community Food Posts linked to this recipe ---
    posts: Mapped[list["Post"]] = relationship(back_populates="recipe")  # noqa: F821

    # --- US4.2: Grocery Items referencing this recipe ---
    grocery_items: Mapped[list["GroceryItem"]] = relationship(  # noqa: F821
        "GroceryItem", back_populates="source_recipe"
    )

    # Discussion comments & cooking tips authored under this recipe
    comments: Mapped[list["RecipeComment"]] = relationship(  # noqa: F821
        back_populates="recipe", cascade="all, delete-orphan", order_by="RecipeComment.created_at"
    )
    saved_by: Mapped[list["SavedRecipe"]] = relationship(  # noqa: F821
        back_populates="recipe", cascade="all, delete-orphan"
    )


    @property
    def tools(self) -> list[str]:
        """Expose tool names in API responses while retaining relational storage."""
        return [tool.name for tool in self.tool_rows]

    # --- US1.5: Personal Recipe Tab (Author display helper) ---
    @property
    def author_username(self) -> str:
        return self.owner.username
    
    tags: Mapped[list["Tag"]] = relationship(
        secondary=recipe_tags, 
        back_populates="recipes", 
        lazy="selectin"  # Automatically loads tags with the recipe without N+1 queries
    )

# --- US1.4: Recipe Creation & Saving (Relational Ingredients Model) ---
class Ingredient(Base):
    __tablename__ = "recipe_ingredients"

    id: Mapped[int] = mapped_column(primary_key=True)
    recipe_id: Mapped[int] = mapped_column(ForeignKey("recipes.id", ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer, default=0)
    name: Mapped[str] = mapped_column(String(100))
    amount: Mapped[float | None] = mapped_column(Float)
    unit: Mapped[str | None] = mapped_column(String(30))
    recipe: Mapped[Recipe] = relationship(back_populates="ingredients")


# --- US1.4: Recipe Creation & Saving (Relational Instruction Steps Model) ---
class RecipeStep(Base):
    __tablename__ = "recipe_steps"
    __table_args__ = (UniqueConstraint("recipe_id", "step_number", name="uq_recipe_step_number"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    recipe_id: Mapped[int] = mapped_column(ForeignKey("recipes.id", ondelete="CASCADE"), index=True)
    step_number: Mapped[int] = mapped_column(Integer)
    instruction: Mapped[str] = mapped_column(Text)
    recipe: Mapped[Recipe] = relationship(back_populates="steps")

# --- US 2.1 (Task 1.1): Dynamic Hashtag Model ---
class Tag(Base):
    __tablename__ = "tags"
    id: Mapped[int] = mapped_column(primary_key=True)
    # Stored unique, lowercase with '#' (e.g., "#japanese"), indexed for O(1) lookups
    name: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    recipes: Mapped[list["Recipe"]] = relationship(
        secondary=recipe_tags, back_populates="tags"
    )

class RecipeTool(Base):
    """A recipe-owned tool; database CASCADE also handles direct recipe deletion."""
    __tablename__ = "recipe_tools"

    id: Mapped[int] = mapped_column(primary_key=True)
    recipe_id: Mapped[int] = mapped_column(ForeignKey("recipes.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(80))
    recipe: Mapped[Recipe] = relationship(back_populates="tool_rows")
