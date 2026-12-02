from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import case, func, select
from sqlalchemy.orm import selectinload

from app.api.deps import CurrentUser, DbSession, OptionalUser
from app.models import CompletedRecipe, Post, Recipe, SavedPost, SavedRecipe, User, UserFollow
from app.schemas.recipe import CookingHistoryItemOut, RecipeSummaryOut
from app.schemas.user import (
    FollowToggleResponse,
    ProfileUpdate,
    UserPrivate,
    UserPublic,
    UserSearchResponse,
    UserSearchResultItem,
)

router = APIRouter(prefix="/api/v1/users", tags=["users"])


def _get_target_user(db: DbSession, user_id: int) -> User:
    user = db.get(User, user_id)
    if user is None or not user.is_active:
        raise HTTPException(status_code=404, detail="User not found")
    return user


def _get_follow_counts(db: DbSession, user_id: int) -> tuple[int, int]:
    followers_count = db.scalar(
        select(func.count(UserFollow.follower_id)).where(UserFollow.following_id == user_id)
    ) or 0
    following_count = db.scalar(
        select(func.count(UserFollow.following_id)).where(UserFollow.follower_id == user_id)
    ) or 0
    return followers_count, following_count


# --- US1.3: User Profile Management (Update Authenticated User Profile) ---
@router.put("/me", response_model=UserPrivate)
def update_me(body: ProfileUpdate, user: CurrentUser, db: DbSession):
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(user, field, value)
    db.commit()
    db.refresh(user)
    return user


# --- US2.3 Task 2.3.2: Get User's Cooking History Endpoint ---
# Placed before /{username} so "me" is not captured as a username path param
@router.get("/me/cooking-history", response_model=list[CookingHistoryItemOut])
def get_my_cooking_history(user: CurrentUser, db: DbSession):
    query = (
        select(
            CompletedRecipe.id,
            CompletedRecipe.recipe_id,
            Recipe.title.label("recipe_title"),
            Recipe.image_url.label("recipe_image_url"),
            CompletedRecipe.cooked_at,
            CompletedRecipe.notes,
            CompletedRecipe.rating,
        )
        .join(Recipe, CompletedRecipe.recipe_id == Recipe.id)
        .where(CompletedRecipe.user_id == user.id)
        .order_by(CompletedRecipe.cooked_at.desc(), CompletedRecipe.id.desc())
    )
    rows = db.execute(query).mappings().all()
    return [CookingHistoryItemOut(**row) for row in rows]


# --- US3.4 Task 3.4.2: Get User's Saved / Bookmarked Posts ---
# Placed before /{username} so "me" is not captured as a username path param
@router.get("/me/saved-posts")
def get_my_saved_posts(user: CurrentUser, db: DbSession):
    post_rows = db.execute(
        select(Post, SavedPost.created_at.label("saved_at"))
        .join(SavedPost, SavedPost.post_id == Post.id)
        .where(SavedPost.user_id == user.id)
    ).all()
    recipe_rows = db.execute(
        select(Recipe, SavedRecipe.created_at.label("saved_at"))
        .join(SavedRecipe, SavedRecipe.recipe_id == Recipe.id)
        .where(SavedRecipe.user_id == user.id)
    ).all()

    combined = []
    for p, saved_at in post_rows:
        combined.append({
            "id": p.id,
            "author_id": p.author_id,
            "caption": p.caption,
            "image_url": p.image_url,
            "media_type": p.media_type,
            "recipe_id": p.recipe_id,
            "is_recipe_bookmark": False,
            "created_at": (saved_at or p.created_at).isoformat() if (saved_at or p.created_at) else None,
        })
    for r, saved_at in recipe_rows:
        combined.append({
            "id": r.id,
            "author_id": r.author_id,
            "caption": r.title,
            "image_url": r.image_url,
            "media_type": "image",
            "recipe_id": r.id,
            "is_recipe_bookmark": True,
            "created_at": (saved_at or r.created_at).isoformat() if (saved_at or r.created_at) else None,
        })

    combined.sort(key=lambda item: item["created_at"] or "", reverse=True)
    return combined


# --- US3.5 Task 3.5.2: Toggle Follow/Unfollow User Endpoint ---
@router.post("/{user_id}/follow", response_model=FollowToggleResponse)
def toggle_follow_user(user_id: int, user: CurrentUser, db: DbSession):
    target = _get_target_user(db, user_id)
    if target.id == user.id:
        raise HTTPException(status_code=400, detail="You cannot follow yourself")

    existing = db.scalar(
        select(UserFollow).where(
            UserFollow.follower_id == user.id,
            UserFollow.following_id == target.id,
        )
    )
    if existing is not None:
        db.delete(existing)
        is_following = False
    else:
        new_follow = UserFollow(follower_id=user.id, following_id=target.id)
        db.add(new_follow)
        is_following = True

    db.commit()

    followers_count, following_count = _get_follow_counts(db, target.id)
    return FollowToggleResponse(
        following=is_following,
        followers_count=followers_count,
        following_count=following_count,
    )


# --- US3.5 Task 3.5.2: Get Follow Status & Follower Counts Endpoint ---
@router.get("/{user_id}/follow", response_model=FollowToggleResponse)
def get_follow_status(user_id: int, db: DbSession, current_user: OptionalUser = None):
    target = _get_target_user(db, user_id)
    followers_count, following_count = _get_follow_counts(db, target.id)

    is_following = False
    if current_user is not None:
        is_following = db.scalar(
            select(UserFollow).where(
                UserFollow.follower_id == current_user.id,
                UserFollow.following_id == target.id,
            )
        ) is not None

    return FollowToggleResponse(
        following=is_following,
        followers_count=followers_count,
        following_count=following_count,
    )


# --- US4.1 Task 4.1.5: Suggested Cooks to Follow Endpoint ---
# Placed before /{username} so /suggested is not captured as a dynamic username
@router.get("/suggested", response_model=list[UserSearchResultItem])
def get_suggested_cooks(
    db: DbSession,
    limit: int = Query(10, ge=1, le=50, description="Maximum number of suggested cooks"),
    current_user: OptionalUser = None,
):
    excluded_ids: set[int] = set()
    followed_ids: set[int] = set()

    if current_user is not None:
        excluded_ids.add(current_user.id)
        already_followed = db.scalars(
            select(UserFollow.following_id).where(UserFollow.follower_id == current_user.id)
        ).all()
        followed_ids = set(already_followed)
        excluded_ids.update(followed_ids)

    base_filter = [User.is_active.is_(True)]
    if excluded_ids:
        base_filter.append(User.id.not_in(excluded_ids))

    if followed_ids:
        mutual_score = func.coalesce(
            func.sum(case((UserFollow.follower_id.in_(followed_ids), 1), else_=0)), 0
        ).label("mutual_score")
        total_followers = func.count(UserFollow.follower_id).label("total_followers")

        stmt = (
            select(User)
            .outerjoin(UserFollow, User.id == UserFollow.following_id)
            .where(*base_filter)
            .group_by(User.id)
            .order_by(mutual_score.desc(), total_followers.desc(), User.username.asc())
            .limit(limit)
        )
    else:
        total_followers = func.count(UserFollow.follower_id).label("total_followers")
        stmt = (
            select(User)
            .outerjoin(UserFollow, User.id == UserFollow.following_id)
            .where(*base_filter)
            .group_by(User.id)
            .order_by(total_followers.desc(), User.username.asc())
            .limit(limit)
        )

    users = db.scalars(stmt).all()
    if not users:
        return []

    user_ids = [u.id for u in users]

    follower_counts_rows = db.execute(
        select(UserFollow.following_id, func.count(UserFollow.follower_id))
        .where(UserFollow.following_id.in_(user_ids))
        .group_by(UserFollow.following_id)
    ).all()
    follower_counts_map = dict(follower_counts_rows)

    following_counts_rows = db.execute(
        select(UserFollow.follower_id, func.count(UserFollow.following_id))
        .where(UserFollow.follower_id.in_(user_ids))
        .group_by(UserFollow.follower_id)
    ).all()
    following_counts_map = dict(following_counts_rows)

    return [
        UserSearchResultItem(
            id=u.id,
            username=u.username,
            bio=u.bio,
            avatar_url=u.avatar_url,
            culinary_preferences=u.culinary_preferences or [],
            created_at=u.created_at,
            is_following=False,
            followers_count=follower_counts_map.get(u.id, 0),
            following_count=following_counts_map.get(u.id, 0),
        )
        for u in users
    ]


# --- US4.1 Task 4.1.1 & 4.1.2: User Search Endpoint ---
# Placed before /{username} so /search is not captured as a dynamic username
@router.get("/search", response_model=UserSearchResponse)
def search_users(
    db: DbSession,
    q: str = Query("", description="Username search query prefix"),
    limit: int = Query(20, ge=1, le=100, description="Page size limit"),
    offset: int = Query(0, ge=0, description="Page offset"),
    current_user: OptionalUser = None,
):
    query = select(User).where(User.is_active.is_(True))

    # Self-exclusion when authenticated (Task 4.1.6)
    if current_user is not None:
        query = query.where(User.id != current_user.id)

    # Case-insensitive prefix matching on username
    stripped_q = q.strip()
    if stripped_q:
        query = query.where(func.lower(User.username).like(f"{stripped_q.lower()}%"))

    # Total matching count
    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0

    # Pagination & alphabetical ordering
    users = db.scalars(
        query.order_by(User.username.asc()).offset(offset).limit(limit)
    ).all()

    if not users:
        return UserSearchResponse(total=total, limit=limit, offset=offset, items=[])

    user_ids = [u.id for u in users]

    # Pre-fetch following IDs for current user to avoid N+1 queries
    followed_ids: set[int] = set()
    if current_user is not None:
        followed_rows = db.scalars(
            select(UserFollow.following_id).where(
                UserFollow.follower_id == current_user.id,
                UserFollow.following_id.in_(user_ids),
            )
        ).all()
        followed_ids = set(followed_rows)

    # Batch query follower counts (Task 4.1.2)
    follower_counts_rows = db.execute(
        select(UserFollow.following_id, func.count(UserFollow.follower_id))
        .where(UserFollow.following_id.in_(user_ids))
        .group_by(UserFollow.following_id)
    ).all()
    follower_counts_map = dict(follower_counts_rows)

    # Batch query following counts (Task 4.1.2)
    following_counts_rows = db.execute(
        select(UserFollow.follower_id, func.count(UserFollow.following_id))
        .where(UserFollow.follower_id.in_(user_ids))
        .group_by(UserFollow.follower_id)
    ).all()
    following_counts_map = dict(following_counts_rows)

    items = [
        UserSearchResultItem(
            id=u.id,
            username=u.username,
            bio=u.bio,
            avatar_url=u.avatar_url,
            culinary_preferences=u.culinary_preferences or [],
            created_at=u.created_at,
            is_following=(u.id in followed_ids),
            followers_count=follower_counts_map.get(u.id, 0),
            following_count=following_counts_map.get(u.id, 0),
        )
        for u in users
    ]

    return UserSearchResponse(
        total=total,
        limit=limit,
        offset=offset,
        items=items,
    )


# --- US1.3: User Profile Management (Public User Profile Lookup) ---
@router.get("/{username}", response_model=UserPublic)
def read_user(username: str, db: DbSession, current_user: OptionalUser = None):
    """Fetch a chef's public profile along with follower counts and follow status.

    Accepts an optional authenticated user so the response reflects whether
    the viewer already follows this chef.
    """
    user = db.scalar(select(User).where(func.lower(User.username) == username.lower()))
    if user is None or not user.is_active:
        raise HTTPException(status_code=404, detail="User not found")

    followers_count, following_count = _get_follow_counts(db, user.id)
    is_following = False
    if current_user is not None:
        is_following = db.scalar(
            select(UserFollow).where(
                UserFollow.follower_id == current_user.id,
                UserFollow.following_id == user.id,
            )
        ) is not None

    return UserPublic(
        id=user.id,
        username=user.username,
        bio=user.bio,
        avatar_url=user.avatar_url,
        culinary_preferences=user.culinary_preferences,
        created_at=user.created_at,
        followers_count=followers_count,
        following_count=following_count,
        is_following=is_following,
    )


# --- Public User Recipes Lookup ---
@router.get("/{username}/recipes", response_model=list[RecipeSummaryOut])
def get_user_recipes(username: str, db: DbSession):
    """Return all recipes published by a given active user, newest first."""
    user = db.scalar(select(User).where(func.lower(User.username) == username.lower()))
    if user is None or not user.is_active:
        raise HTTPException(status_code=404, detail="User not found")

    recipes = db.scalars(
        select(Recipe)
        .options(selectinload(Recipe.owner), selectinload(Recipe.tags))
        .where(Recipe.author_id == user.id)
        .order_by(Recipe.created_at.desc())
    ).all()
    return recipes
