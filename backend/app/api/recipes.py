from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, HTTPException, Query, Response
from sqlalchemy import func, select, distinct, or_
from sqlalchemy.orm import selectinload

from app.api.deps import CurrentUser, DbSession, OptionalUser
from app.models import CompletedRecipe, Ingredient, Recipe, RecipeComment, RecipeStep, RecipeTool, SavedRecipe, Tag, User
from app.schemas.recipe import (
    CompletedRecipeOut,
    LogCookedRequest,
    RecipeCommentCreate,
    RecipeCommentOut,
    RecipeCreate,
    RecipeOut,
    RecipeSearchResult,
    RecipeUpdate,
)

router = APIRouter(prefix="/api/v1/recipes", tags=["recipes"])


# --- US1.4 & US1.5: Recipe Helper (Lookup by ID) ---
def _get_recipe(db: DbSession, recipe_id: int) -> Recipe:
    recipe = db.get(Recipe, recipe_id)
    if recipe is None:
        raise HTTPException(status_code=404, detail="Recipe not found")
    return recipe


# --- US1.4 & US1.5: Recipe Authorization Helper (Owner or Admin Check) ---
def _require_owner(recipe: Recipe, user: User) -> None:
    if recipe.author_id != user.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="You can only change your own recipes")


# --- US1.4: Recipe Creation & Saving Helper (Attach Ingredients & Steps) ---
def _set_children(recipe: Recipe, body: RecipeCreate) -> None:
    recipe.ingredients = [Ingredient(position=i, **item.model_dump()) for i, item in enumerate(body.ingredients)]
    # Full recipe updates replace tools too; omitted tools default to an empty list.
    recipe.tool_rows = [RecipeTool(name=name) for name in body.tools]
    recipe.steps = [RecipeStep(**step.model_dump()) for step in body.steps]


# --- US1.4: Recipe Creation & Saving (Create Recipe Endpoint) ---
@router.post("", response_model=RecipeOut, status_code=201)
def create_recipe(body: RecipeCreate, user: CurrentUser, db: DbSession):
    recipe = Recipe(owner=user, **body.model_dump(exclude={"ingredients", "steps", "tools", "tags"}))
    _set_children(recipe, body)
    db.add(recipe)

    for tag_name in body.tags:
        tag = db.scalars(select(Tag).where(Tag.name == tag_name)).first()
        if not tag:
            tag = Tag(name=tag_name)
            db.add(tag)
        recipe.tags.append(tag)

    db.commit()
    db.refresh(recipe)
    return recipe


# --- US2.1 & US2.2: Search & Filter Endpoint ---
@router.get("", response_model=RecipeSearchResult)
def search_recipes(
    db: DbSession,
    q: str | None = Query(default=None, max_length=100, description="Title/keyword query"),
    tag: str | None = Query(default=None),
    cuisine: str | None = Query(default=None, max_length=250, description="Comma-separated cuisines"),
    meal_type: str | None = Query(default=None, max_length=50),
    difficulty: str | None = Query(default=None),
    ingredient: str | None = Query(default=None, max_length=100),
    dietary: str | None = Query(default=None, description="Comma-separated dietary tags"),
    occasion: str | None = Query(default=None, description="Comma-separated occasion tags"),
    max_time: int | None = Query(default=None, ge=1, description="Max total cooking and prep mins"),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
):
    query = select(Recipe).options(selectinload(Recipe.owner), selectinload(Recipe.tags))
    filters = []

    # Tag filter (US2.1 & Custom Hashtag Multi-Filter)
    if tag and tag.strip():
        raw_tags = [t.strip() for t in tag.split(",") if t.strip()]
        unique_tags = list(dict.fromkeys(raw_tags))
        for raw_tag in unique_tags:
            norm = raw_tag if raw_tag.startswith("#") else f"#{raw_tag}"
            filters.append(Recipe.tags.any(func.lower(Tag.name) == norm.lower()))

    # Text search across title, description, and ingredient names (US2.2)
    if q and q.strip():
        term = f"%{q.strip()}%"
        filters.append(
            or_(
                Recipe.title.ilike(term),
                Recipe.description.ilike(term),
                Recipe.ingredients.any(Ingredient.name.ilike(term)),
            )
        )

    # Faceted category & ingredient filters (multi-cuisine OR match)
    if cuisine and cuisine.strip():
        raw_cuisines = [c.strip().lower() for c in cuisine.split(",") if c.strip()]
        if raw_cuisines:
            filters.append(func.lower(Recipe.cuisine).in_(raw_cuisines))
    if meal_type and meal_type.strip():
        filters.append(func.lower(Recipe.meal_type) == meal_type.strip().lower())
    if difficulty and difficulty.strip():
        filters.append(Recipe.difficulty == difficulty.strip().lower())
    if ingredient and ingredient.strip():
        filters.append(Recipe.ingredients.any(Ingredient.name.ilike(f"%{ingredient.strip()}%")))

    # Multi-select Dietary Filter (US4.4: strict AND intersection)
    if dietary and dietary.strip():
        raw_tags = [t.strip() for t in dietary.split(",") if t.strip()]
        unique_tags = list(dict.fromkeys(raw_tags))
        for raw_tag in unique_tags:
            norm = raw_tag if raw_tag.startswith("#") else f"#{raw_tag}"
            filters.append(Recipe.tags.any(func.lower(Tag.name) == norm.lower()))

    # Occasion Tag Filter (US4.4: supports single or comma-separated multi-select OR match)
    if occasion and occasion.strip():
        raw_occasions = [t.strip() for t in occasion.split(",") if t.strip()]
        unique_occasions = list(dict.fromkeys(raw_occasions))
        occasion_clauses = []
        for raw_occ in unique_occasions:
            norm_occ = raw_occ if raw_occ.startswith("#") else f"#{raw_occ}"
            occasion_clauses.append(Recipe.tags.any(func.lower(Tag.name) == norm_occ.lower()))
        if occasion_clauses:
            filters.append(or_(*occasion_clauses))

    # Max Cooking Time Filter (US4.4: prep_time + cook_time <= max_time)
    if max_time is not None:
        total_time = func.coalesce(Recipe.prep_time_mins, 0) + func.coalesce(Recipe.cook_time_mins, 0)
        filters.append(total_time <= max_time)

    if filters:
        query = query.where(*filters)

    # Total count matching filters
    count_query = select(func.count()).select_from(query.order_by(None).subquery())
    total = db.scalar(count_query) or 0

    # Fetch matching recipes
    query = (
        query.order_by(Recipe.created_at.desc(), Recipe.id.desc())
        .offset(offset)
        .limit(limit)
    )
    items = db.scalars(query).all()

    return RecipeSearchResult(
        total=total,
        limit=limit,
        offset=offset,
        items=items,
    )


# --- US1.5: Personal Recipe Tab (Get Author-Filtered Saved Recipes with Pagination) ---
@router.get("/my-recipes", response_model=list[RecipeOut])
def my_recipes(user: CurrentUser, db: DbSession, offset: int = Query(default=0, ge=0),
               limit: int = Query(default=20, ge=1, le=100),
               include_saved: bool = Query(default=False)):
    # Opt in for attachment picking; My Recipes keeps its author-only edit/delete semantics.
    # A subquery/OR avoids duplicate rows when a user has also saved their own recipe.
    in_library = Recipe.author_id == user.id
    if include_saved:
        saved_ids = select(SavedRecipe.recipe_id).where(SavedRecipe.user_id == user.id)
        in_library = or_(in_library, Recipe.id.in_(saved_ids))
    query = (select(Recipe).where(in_library)
             .options(selectinload(Recipe.ingredients), selectinload(Recipe.steps), selectinload(Recipe.owner), selectinload(Recipe.tool_rows))
             .order_by(Recipe.created_at.desc(), Recipe.id.desc()).offset(offset).limit(limit))
    return db.scalars(query).all()


# --- US1.5: Recipe Detail View (Read Recipe by ID) ---
@router.get("/{recipe_id}", response_model=RecipeOut)
def read_recipe(recipe_id: int, db: DbSession):
    return _get_recipe(db, recipe_id)


# --- US1.4: Recipe Creation & Saving (Update Recipe Endpoint) ---
@router.put("/{recipe_id}", response_model=RecipeOut)
def update_recipe(recipe_id: int, body: RecipeUpdate, user: CurrentUser, db: DbSession):
    recipe = _get_recipe(db, recipe_id)
    _require_owner(recipe, user)
    for field, value in body.model_dump(exclude={"ingredients", "steps", "tools", "tags"}).items():
        setattr(recipe, field, value)
    # Delete old ordered rows before inserting replacements with the same step numbers.
    recipe.ingredients.clear()
    recipe.steps.clear()
    recipe.tags.clear()
    db.flush()
    _set_children(recipe, body)
    for tag_name in body.tags:
        tag = db.scalars(select(Tag).where(Tag.name == tag_name)).first()
        if not tag:
            tag = Tag(name=tag_name)
            db.add(tag)
        recipe.tags.append(tag)
    db.commit()
    db.refresh(recipe)
    return recipe


# --- US1.5: Recipe Management (Delete Recipe Endpoint) ---
@router.delete("/{recipe_id}", status_code=204)
def delete_recipe(recipe_id: int, user: CurrentUser, db: DbSession):
    recipe = _get_recipe(db, recipe_id)
    _require_owner(recipe, user)
    db.delete(recipe)
    db.commit()
    return Response(status_code=204)


# --- US2.3 Task 2.3.2: Mark Recipe as Completed Endpoint ---
@router.post("/{recipe_id}/complete", response_model=CompletedRecipeOut, status_code=201)
def complete_recipe(recipe_id: int, body: LogCookedRequest, user: CurrentUser, db: DbSession):
    recipe = _get_recipe(db, recipe_id)

    # US2.3 Guardrail: Prevent duplicate logs within a 60-second window
    cutoff = datetime.now(timezone.utc) - timedelta(seconds=60)
    recent = db.scalar(
        select(CompletedRecipe).where(
            CompletedRecipe.user_id == user.id,
            CompletedRecipe.recipe_id == recipe.id,
            CompletedRecipe.cooked_at >= cutoff,
        )
    )
    if recent is not None:
        raise HTTPException(
            status_code=400,
            detail="Recipe was already marked as cooked within the last 60 seconds",
        )

    entry = CompletedRecipe(
        user_id=user.id,
        recipe_id=recipe.id,
        notes=body.notes,
        rating=body.rating,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


# --- Recipe Discussion Comments & Tips Endpoints ---
@router.get("/{recipe_id}/comments", response_model=list[RecipeCommentOut])
def get_recipe_comments(
    recipe_id: int,
    db: DbSession,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
):
    """List paginated comments for a recipe in chronological order (oldest first)."""
    recipe = _get_recipe(db, recipe_id)
    # Eagerly load comment authors to avoid N+1 queries when building the response.
    comments = db.scalars(
        select(RecipeComment)
        .options(selectinload(RecipeComment.user))
        .where(RecipeComment.recipe_id == recipe.id)
        .order_by(RecipeComment.created_at.asc())
        .offset(offset)
        .limit(limit)
    ).all()
    return [
        RecipeCommentOut(
            id=c.id,
            recipe_id=c.recipe_id,
            user_id=c.user_id,
            username=c.user.username if c.user else "",
            avatar_url=c.user.avatar_url if c.user else None,
            content=c.content,
            created_at=c.created_at,
        )
        for c in comments
    ]


@router.post("/{recipe_id}/comments", response_model=RecipeCommentOut, status_code=201)
def create_recipe_comment(
    recipe_id: int,
    body: RecipeCommentCreate,
    user: CurrentUser,
    db: DbSession,
):
    """Post a new comment or cooking tip on a recipe as the authenticated user."""
    recipe = _get_recipe(db, recipe_id)
    comment = RecipeComment(
        recipe_id=recipe.id,
        user_id=user.id,
        content=body.content.strip(),
    )
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return RecipeCommentOut(
        id=comment.id,
        recipe_id=comment.recipe_id,
        user_id=comment.user_id,
        username=user.username,
        avatar_url=user.avatar_url,
        content=comment.content,
        created_at=comment.created_at,
    )


@router.delete("/{recipe_id}/comments/{comment_id}", status_code=204)
def delete_recipe_comment(
    recipe_id: int,
    comment_id: int,
    user: CurrentUser,
    db: DbSession,
):
    """Delete a comment. Allowed for the comment's author or an admin user."""
    comment = db.get(RecipeComment, comment_id)
    # Verify the comment belongs to the requested recipe to prevent cross-recipe ID tampering.
    if comment is None or comment.recipe_id != recipe_id:
        raise HTTPException(status_code=404, detail="Comment not found")
    if comment.user_id != user.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="You can only delete your own comments")
    db.delete(comment)
    db.commit()
    return Response(status_code=204)


@router.get("/{recipe_id}/bookmark")
def get_recipe_bookmark_status(recipe_id: int, user: OptionalUser, db: DbSession):
    """Return whether the current authenticated user has bookmarked this recipe."""
    _get_recipe(db, recipe_id)
    if user is None:
        return {"bookmark": False, "bookmarked": False}
    existing = db.scalar(
        select(SavedRecipe).where(
            SavedRecipe.user_id == user.id,
            SavedRecipe.recipe_id == recipe_id,
        )
    )
    is_saved = existing is not None
    return {"bookmark": is_saved, "bookmarked": is_saved}


@router.post("/{recipe_id}/bookmark")
def toggle_recipe_bookmark(recipe_id: int, user: CurrentUser, db: DbSession):
    """Toggle bookmark / saved status for a recipe."""
    _get_recipe(db, recipe_id)
    existing = db.scalar(
        select(SavedRecipe).where(
            SavedRecipe.user_id == user.id,
            SavedRecipe.recipe_id == recipe_id,
        )
    )
    if existing:
        db.delete(existing)
        db.commit()
        return {"bookmark": False, "bookmarked": False}
    saved = SavedRecipe(user_id=user.id, recipe_id=recipe_id)
    db.add(saved)
    db.commit()
    return {"bookmark": True, "bookmarked": True}
