from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.schemas.media import validate_media_location
from app.schemas.user import RequestModel


# --- US1.4: Recipe Creation & Saving (Ingredient Input Schema) ---
class IngredientIn(RequestModel):
    name: str = Field(min_length=1, max_length=100)
    amount: float = Field(gt=0, allow_inf_nan=False)
    # US2.4: Restrict new inputs; IngredientOut still accepts legacy unit strings.
    unit: Literal["g", "kg", "oz", "lb", "cup", "tbsp", "tsp", "ml", "l", "count", "pinch"]

    @field_validator("name", "unit")
    @classmethod
    def strip_required(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Must not be blank")
        return value.strip()


# --- US1.5: Personal Recipe Tab (Ingredient Output Schema) ---
class IngredientOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    # Preserve unknown measurements in legacy recipes rather than inventing data.
    amount: float | None
    unit: str | None


# --- US1.4: Recipe Creation & Saving (Recipe Step Input Schema) ---
class RecipeStepIn(RequestModel):
    step_number: int = Field(ge=1)
    instruction: str = Field(min_length=3, max_length=10000)

    @field_validator("instruction")
    @classmethod
    def strip_instruction(cls, value: str) -> str:
        if len(value.strip()) < 3:
            raise ValueError("Instructions must contain at least 3 characters")
        return value.strip()


# --- US1.5: Personal Recipe Tab (Recipe Step Output Schema) ---
class RecipeStepOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    step_number: int
    instruction: str


# --- US1.4: Recipe Creation & Saving (Recipe Creation Schema) ---
class RecipeCreate(RequestModel):
    title: str = Field(min_length=3, max_length=150)
    description: str | None = Field(default=None, max_length=2000)
    cuisine: str | None = Field(default=None, max_length=50)
    meal_type: str | None = Field(default=None, max_length=50)
    difficulty: Literal["easy", "medium", "hard"] = "medium"
    image_url: str | None = Field(default=None, max_length=255)
    prep_time_mins: int = Field(default=0, ge=0, le=10000)
    cook_time_mins: int = Field(default=0, ge=0, le=10000)
    servings: int = Field(default=1, ge=1, le=100)
    ingredients: list[IngredientIn] = Field(min_length=1, max_length=200)
    tools: list[str] = Field(default_factory=list, max_length=50)
    steps: list[RecipeStepIn] = Field(min_length=1, max_length=200)

    tags: list[str] = Field(default_factory=list)
    @field_validator("tools")
    @classmethod
    def clean_tools(cls, values: list[str]) -> list[str]:
        """Trim names and deduplicate case-insensitively, preserving first spelling/order."""
        tools = []
        for value in values:
            name = value.strip()
            if not name or len(name) > 80:
                raise ValueError("Tool names must contain 1 to 80 characters")
            if name.casefold() not in {tool.casefold() for tool in tools}:
                tools.append(name)
        return tools

    @field_validator("title")
    @classmethod
    def strip_title(cls, value: str) -> str:
        if len(value.strip()) < 3:
            raise ValueError("Title must contain at least 3 characters")
        return value.strip()

    @field_validator("image_url")
    @classmethod
    def valid_image(cls, value: str | None) -> str | None:
        return validate_media_location(value)

    @model_validator(mode="after")
    def ordered_steps(self):
        if [step.step_number for step in self.steps] != list(range(1, len(self.steps) + 1)):
            raise ValueError("Steps must be ordered consecutively starting at 1")
        return self
    
    @field_validator("tags")
    @classmethod
    def clean_tags(cls, tags: list[str]) -> list[str]:
        cleaned = []
        for tag in tags:
            if not isinstance(tag, str) or not tag.strip():
                raise ValueError("Tag must not be empty")
            t = tag.strip()
            if " " in t:
                raise ValueError("Tags cannot contain spaces")
            if not t.startswith("#"):
                t = f"#{t}"
            cleaned.append(t.lower())
        return cleaned


# --- US1.4: Recipe Creation & Saving (Recipe Full Update Schema) ---
class RecipeUpdate(RecipeCreate):
    """PUT replaces the recipe, ingredients, and ordered steps."""


# --- US1.5: Personal Recipe Tab & Recipe Detail (Recipe Output Schema) ---
class RecipeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    author_id: int
    author_username: str
    title: str
    description: str | None
    cuisine: str | None
    meal_type: str | None
    difficulty: str
    image_url: str | None
    prep_time_mins: int
    cook_time_mins: int
    servings: int
    ingredients: list[IngredientOut]
    tools: list[str]
    steps: list[RecipeStepOut]
    created_at: datetime
    updated_at: datetime

    tags: list[str] = []

    @field_validator("tags", mode="before")
    @classmethod
    def format_tags(cls, v):
        if v and hasattr(v[0], "name"):
            return [tag.name for tag in v]
        return v or []


# --- US2.2: Recipe Search & Discovery (Search Result Schemas) ---
class RecipeSummaryOut(BaseModel):
    """Lightweight recipe summary returned in search grids and listing cards."""
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    author_username: str
    cuisine: str | None = None
    meal_type: str | None = None
    difficulty: str
    cook_time_mins: int
    image_url: str | None = None
    tags: list[str] = []

    @field_validator("tags", mode="before")
    @classmethod
    def format_tags(cls, v):
        if v and hasattr(v[0], "name"):
            return [tag.name for tag in v]
        return v or []


class RecipeSearchResult(BaseModel):
    """Paginated search response with total hit count and current window."""
    total: int
    limit: int
    offset: int
    items: list[RecipeSummaryOut]


# --- US2.3 Task 2.3.2: Cooking History Request & Response Schemas ---
class LogCookedRequest(RequestModel):
    notes: str | None = Field(default=None, max_length=500)
    rating: int | None = Field(default=None, ge=1, le=5)


class CompletedRecipeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    recipe_id: int
    user_id: int
    cooked_at: datetime
    notes: str | None
    rating: int | None


class CookingHistoryItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    recipe_id: int
    recipe_title: str
    recipe_image_url: str | None
    cooked_at: datetime
    notes: str | None
    rating: int | None


class RecipeCommentCreate(RequestModel):
    """Payload for submitting a new comment or cooking tip on a recipe."""

    content: str = Field(min_length=1, max_length=1000)

    @field_validator("content")
    @classmethod
    def validate_content_non_empty(cls, v: str) -> str:
        stripped = v.strip()
        if not stripped:
            raise ValueError("Comment content cannot be empty or whitespace-only")
        return stripped


class RecipeCommentOut(BaseModel):
    """Serialized recipe comment including lightweight author metadata for display."""

    model_config = ConfigDict(from_attributes=True)
    id: int
    recipe_id: int
    user_id: int
    username: str
    avatar_url: str | None = None
    content: str
    created_at: datetime
