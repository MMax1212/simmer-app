# Technical Specification: Simmer Sprint 3 — Community Feed, Dish Posts, Likes, Comments, Bookmarks & Following

**Feature / Milestone:** Sprint 3 — Social Community Feed & Engagement Platform  
**Status:** Approved  
**Date:** 2026-11-07  
**Engineering Model:** Full-Stack Vertical Slice Architecture  
**Team Members (Full-Stack Developers):**  
- **Maximo Mora** (Product Owner & Full-Stack Developer — Feature Lead for US3.3 & Social Integration)  
- **Ulises Diaz** (Scrum Master & Full-Stack Developer)  
- **Bryan Moreno** (Full-Stack Developer — Social Graph & Feed Lead for US3.5)  
- **John Weaver** (Full-Stack Developer — Post Schema & Migrations)  
- **Benjamin Ong** (Full-Stack Developer — SPK-3.1 Grocery Spike & QA)  

**Related Documents:**  
- [intent.md](./intent.md) — Sprint 3 Intent, Non-Goals & Acceptance Scenarios  
- [Sprint_Plan_3.md](./Sprint_Plan_3.md) — Sprint 3 Work Breakdown & Task Estimates  
- [Release_Plan_v1.1.md](../Release_Plan_v1.1.md) — Release Plan & Capacity Analysis  
- [Architecture_Design.md](../Architecture_Design.md) — System Architecture & Data Layer  

---

## 1. Scope & Engineering Model

### 1.1 Scope Overview
This specification defines the database models, Alembic migrations, Pydantic v2 DTOs, REST API contracts, TypeScript interfaces, React UI components, and verification suites for **Sprint 3** of Simmer.

Sprint 3 delivers five feature stories and one technical spike totaling **21 story points** and **104 ideal engineering hours**:
1. **US3.1:** Publish Food Posts (Photos/Videos, Captions, Optional Recipe Links) — *5 pts (22h)*
2. **US3.2:** Edit & Delete Posts (Author-Only Lifecycle Management) — *3 pts (13h)*
3. **US3.3:** Likes & Comments on Community Posts (Feature Lead: Maximo Mora) — *5 pts (24h)*
4. **US3.4:** Bookmark / Save Posts & Profile Saved Collection — *3 pts (16h)*
5. **US3.5:** Follow Users & Fan-Out-On-Read Timeline Feed — *3 pts (21h)*
6. **SPK-3.1:** Grocery Checklist Aggregation Algorithm Spike — *2 pts (8h)*

---

### 1.2 Full-Stack Vertical Slice Architecture
All 5 team members operate as **Full-Stack Developers** owning vertical slices end-to-end across all architectural tiers:

```
+----------------------------------------------------------------------------------+
|                       VERTICAL SLICE FEATURE OWNERSHIP                           |
|                                                                                  |
|  [US3.1: Posts] [US3.2: Lifecycle] [US3.3: Likes/Comments] [US3.4: Save] [US3.5] |
+----------------------------------------------------------------------------------+
|  Presentation Tier: React 18, TypeScript, Tailwind CSS, Vite                     |
|  (Home.tsx, Profile.tsx, FeedCard, LikeButton, CommentDrawer, Bookmark/Follow)   |
+----------------------------------------------------------------------------------+
|  Application Tier: FastAPI, Pydantic v2 DTOs                                     |
|  (posts.router, posts.comments_router, feed.router, users.router, Auth Guards)   |
+----------------------------------------------------------------------------------+
|  Persistence Tier: SQLAlchemy 2.0 ORM, Alembic Migrations (0005–0009), SQLite    |
|  (posts, post_likes, post_comments, saved_posts, user_follows)                   |
+----------------------------------------------------------------------------------+
|  Verification Tier: Pytest (Backend API/ORM) & Vitest (Frontend Components)      |
+----------------------------------------------------------------------------------+
```

---

### 1.3 Definition of Done (Task & Story Checklist)
1. **Spec First:** Task specification authored under `docs/tasks/sprint-3/<TASK_ID>.md`, committed, and tagged `<TASK_ID>-base`.
2. **Database:** Sequential Alembic migrations (`0005`–`0009`) implement foreign keys, unique/check constraints, indexes, and reversible `downgrade()` paths.
3. **Backend API:** FastAPI routes registered under `/api/v1/`, strict Pydantic v2 validation, eager relation loading (`selectinload`), and clear HTTP status codes (`200`, `201`, `204`, `400`, `401`, `403`, `404`, `422`).
4. **Frontend UI:** Responsive React components with optimistic feedback where appropriate, rollback on failure, loading/empty states, and ARIA accessibility attributes.
5. **Testing & Merge:** Automated Pytest and Vitest suites pass 100%, PR reviewed and merged into `main`, and merge commit tagged `<TASK_ID>-done`.

---

## 2. Database Schema & Relational Models

```mermaid
erDiagram
    USERS ||--o{ POSTS : "authors (CASCADE)"
    USERS ||--o{ POST_LIKES : "likes (CASCADE)"
    USERS ||--o{ POST_COMMENTS : "writes (CASCADE)"
    USERS ||--o{ SAVED_POSTS : "bookmarks (CASCADE)"
    USERS ||--o{ USER_FOLLOWS : "follower / following (CASCADE)"

    RECIPES |o--o{ POSTS : "linked_in (SET NULL)"

    POSTS ||--o{ POST_LIKES : "receives (CASCADE)"
    POSTS ||--o{ POST_COMMENTS : "has (CASCADE)"
    POSTS ||--o{ SAVED_POSTS : "saved_in (CASCADE)"

    POSTS {
        int id PK
        int author_id FK "Indexed"
        text caption
        text image_url
        string media_type "image | video"
        int recipe_id FK "Nullable, Indexed"
        datetime created_at "Indexed"
        datetime updated_at
    }

    POST_LIKES {
        int id PK
        int user_id FK "Indexed"
        int post_id FK "Indexed"
        datetime created_at
    }

    POST_COMMENTS {
        int id PK
        int user_id FK "Indexed"
        int post_id FK "Indexed"
        text content
        datetime created_at "Indexed"
    }

    SAVED_POSTS {
        int id PK
        int user_id FK "Indexed"
        int post_id FK "Indexed"
        datetime created_at "Indexed"
    }

    USER_FOLLOWS {
        int follower_id PK,FK "Indexed"
        int following_id PK,FK "Indexed"
        datetime created_at
    }
```

### 2.1 Table: `posts` (`backend/app/models/post.py` — Migration `0005_create_posts_table`)
Stores community dish posts authored by users:

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | Primary Key, Autoincrement | Unique post ID |
| `author_id` | Integer | Foreign Key (`users.id`, ondelete: `CASCADE`), Not Null, Index | Post author |
| `caption` | Text | Not Null | Commentary, description, or dish notes |
| `image_url` | Text | Not Null | Media URL, upload path, or data URI |
| `media_type` | String(20) | Not Null, Default: `"image"` | Media kind (`"image"` or `"video"`) |
| `recipe_id` | Integer | Foreign Key (`recipes.id`, ondelete: `SET NULL`), Nullable, Index | Optional linked recipe |
| `created_at` | DateTime(tz) | Not Null, Default: `UTC now`, Index | Publication timestamp |
| `updated_at` | DateTime(tz) | Not Null, Default: `UTC now` | Last edit timestamp |

### 2.2 Table: `post_likes` (`backend/app/models/post_like.py` — Migration `0007_post_likes_and_comments`)
Tracks per-user likes on posts:

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | Primary Key, Autoincrement | Unique like record ID |
| `user_id` | Integer | Foreign Key (`users.id`, ondelete: `CASCADE`), Not Null, Index | User who liked |
| `post_id` | Integer | Foreign Key (`posts.id`, ondelete: `CASCADE`), Not Null, Index | Liked post ID |
| `created_at` | DateTime(tz) | Not Null, Default: `UTC now` | Timestamp liked |

- *Constraint:* `UniqueConstraint("user_id", "post_id", name="uq_user_post_like")`

### 2.3 Table: `post_comments` (`backend/app/models/post_comment.py` — Migration `0007_post_likes_and_comments`)
Stores comments authored under community posts:

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | Primary Key, Autoincrement | Unique comment ID |
| `user_id` | Integer | Foreign Key (`users.id`, ondelete: `CASCADE`), Not Null, Index | Comment author |
| `post_id` | Integer | Foreign Key (`posts.id`, ondelete: `CASCADE`), Not Null, Index | Parent post ID |
| `content` | Text | Not Null | Comment body text |
| `created_at` | DateTime(tz) | Not Null, Default: `UTC now`, Index | Chronological order key |

### 2.4 Table: `saved_posts` (`backend/app/models/saved_post.py` — Migration `0008_saved_posts`)
Tracks bookmarked posts in personal collections:

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | Integer | Primary Key, Autoincrement | Unique bookmark ID |
| `user_id` | Integer | Foreign Key (`users.id`, ondelete: `CASCADE`), Not Null, Index | Bookmark owner |
| `post_id` | Integer | Foreign Key (`posts.id`, ondelete: `CASCADE`), Not Null, Index | Target post ID |
| `created_at` | DateTime(tz) | Not Null, Default: `UTC now`, Index | Timestamp bookmarked |

- *Constraint:* `UniqueConstraint("user_id", "post_id", name="uq_saved_posts_user_post")`

### 2.5 Table: `user_follows` (`backend/app/models/user_follow.py` — Migration `0009_user_follows`)
Stores the follower/following social graph:

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `follower_id` | Integer | Primary Key, Foreign Key (`users.id`, ondelete: `CASCADE`), Index | User following |
| `following_id` | Integer | Primary Key, Foreign Key (`users.id`, ondelete: `CASCADE`), Index | User being followed |
| `created_at` | DateTime(tz) | Not Null, Default: `UTC now` | Timestamp followed |

- *Constraint:* `CheckConstraint("follower_id != following_id", name="ck_user_follows_no_self_follow")`

---

## 3. Pydantic DTOs & TypeScript Interfaces

### 3.1 Backend Pydantic Schemas (`backend/app/schemas/`)

#### Post, Like & Comment Schemas (`backend/app/schemas/post.py`)
```python
class PostCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    caption: str = Field(min_length=1, max_length=2000)
    image_url: str = Field(min_length=1, max_length=1000)
    media_type: Literal["image", "video"] = "image"
    recipe_id: int | None = None

class PostResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    author_id: int
    author_username: str
    caption: str
    image_url: str
    media_type: str
    recipe_id: int | None
    recipe_title: str | None
    created_at: datetime
    updated_at: datetime

class PostUpdate(PostCreate):
    @field_validator("caption", "image_url")
    @classmethod
    def reject_blank_content(cls, value: str) -> str: ...

class LikeToggleResponse(BaseModel):
    liked: bool
    likes_count: int = Field(ge=0)

class CommentCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    content: str = Field(min_length=1, max_length=1000)

    @field_validator("content")
    @classmethod
    def validate_content_non_empty(cls, v: str) -> str: ...

class CommentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    post_id: int
    user_id: int
    username: str
    avatar_url: str | None = None
    content: str
    created_at: datetime
```

#### Feed & Follow Schemas (`backend/app/schemas/feed.py` & `backend/app/schemas/user.py`)
```python
class FeedPostAuthor(BaseModel):
    id: int
    username: str
    avatar_url: str | None = None

class FeedPostRecipe(BaseModel):
    id: int
    title: str
    image_url: str | None = None
    cook_time_mins: int = 0
    difficulty: str | None = None

class FeedPostOut(BaseModel):
    id: int
    author_id: int
    caption: str
    image_url: str
    media_type: str = "image"
    recipe_id: int | None = None
    created_at: datetime
    updated_at: datetime | None = None
    author: FeedPostAuthor | None = None
    recipe: FeedPostRecipe | None = None
    likes_count: int = 0
    comments_count: int = 0

class FeedResponse(BaseModel):
    total: int
    limit: int
    offset: int
    items: list[FeedPostOut]

class FollowToggleResponse(BaseModel):
    following: bool
    followers_count: int
    following_count: int
```

### 3.2 Frontend TypeScript Interfaces (`frontend/src/services/api.ts`)
```typescript
export interface LikeToggleResponse {
  liked: boolean;
  likes_count: number;
}

export interface Comment {
  id: number;
  post_id: number;
  user_id: number;
  username: string;
  avatar_url?: string | null;
  content: string;
  created_at: string;
}

export interface FollowToggleResponse {
  following: boolean;
  followers_count: number;
  following_count: number;
}

export interface FeedPostAuthor {
  id: number;
  username: string;
  avatar_url: string | null;
}

export interface FeedPostRecipe {
  id: number;
  title: string;
  cook_time_mins: number;
  difficulty: string;
}

export interface FeedPost {
  id: number;
  caption: string | null;
  image_url: string;
  media_type: string;
  created_at: string;
  author: FeedPostAuthor;
  recipe: FeedPostRecipe | null;
}

export interface FeedResponse {
  total: number;
  limit: number;
  offset: number;
  items: FeedPost[];
}
```

---

## 4. REST API Endpoint Specifications

### 4.1 Posts & Lifecycle Endpoints (`backend/app/api/posts.py` — `/api/v1/posts`)
- **`POST /api/v1/posts`** (`US3.1`): Publish a new community post.
  - *Auth:* Required (`CurrentUser`).
  - *Body:* `PostCreate`. Validates optional `recipe_id` exists (`404` if missing).
  - *Response:* `201 Created` $\rightarrow$ `PostResponse`.
- **`GET /api/v1/posts/{post_id}`** (`US3.1`): Retrieve a single community post with author username and linked recipe title.
  - *Auth:* Public.
  - *Response:* `200 OK` $\rightarrow$ `PostResponse` (or `404` if missing).
- **`PUT /api/v1/posts/{post_id}`** (`US3.2`): Replace editable post fields (`caption`, `image_url`, `media_type`, `recipe_id`).
  - *Auth:* Required, author-only (`403` if `post.author_id != user.id`; `404` if post or linked recipe not found).
  - *Response:* `200 OK` $\rightarrow$ `PostResponse`.
- **`DELETE /api/v1/posts/{post_id}`** (`US3.2`): Delete a post and cascade to child likes, comments, and bookmarks (never deletes linked recipe).
  - *Auth:* Required, author-only (`403` if not author; `404` if missing).
  - *Response:* `204 No Content`.

### 4.2 Likes & Comments Endpoints (`US3.3` — Feature Lead: Maximo Mora)
- **`POST /api/v1/posts/{post_id}/like`**: Toggle calling user's like on a post and return updated aggregate count.
  - *Auth:* Required (`CurrentUser`). Returns `404` if post does not exist.
  - *Response:* `200 OK` $\rightarrow$ `LikeToggleResponse(liked, likes_count)`.
- **`GET /api/v1/posts/{post_id}/comments`**: List comments for a post in chronological order (`created_at ASC`).
  - *Auth:* Public.
  - *Query Params:* `limit: int = 50`, `offset: int = 0`. Returns `404` if post missing.
  - *Response:* `200 OK` $\rightarrow$ `list[CommentOut]`.
- **`POST /api/v1/posts/{post_id}/comments`**: Create a new comment under a post.
  - *Auth:* Required (`CurrentUser`). Rejects blank/whitespace-only content (`422`) and missing post (`404`).
  - *Body:* `CommentCreate`.
  - *Response:* `201 Created` $\rightarrow$ `CommentOut`.
- **`DELETE /api/v1/comments/{comment_id}`** & **`DELETE /api/v1/posts/{post_id}/comments/{comment_id}`**: Delete a comment.
  - *Auth:* Required (`CurrentUser`). Allowed for comment author (`comment.user_id == user.id`) or admin (`user.role == "admin"`); otherwise `403 Forbidden`. Returns `404` if comment missing.
  - *Response:* `204 No Content`.

### 4.3 Bookmarks, Following & Feed Endpoints (`US3.4`, `US3.5`)
- **`POST /api/v1/posts/{post_id}/bookmark`** (`US3.4`): Toggle bookmark status for calling user (`200 OK` $\rightarrow$ `{"bookmark": bool, "bookmarked": bool}`).
- **`GET /api/v1/users/me/saved-posts`** (`US3.4`): Retrieve authenticated user's bookmarked posts ordered newest-saved first (`200 OK`).
- **`POST /api/v1/users/{user_id}/follow`** (`US3.5`): Toggle follow/unfollow relationship (`400` on self-follow, `404` if target missing). Returns `FollowToggleResponse`.
- **`GET /api/v1/users/{user_id}/follow`** (`US3.5`): Return target user's follower/following counts and calling user's follow state (`FollowToggleResponse`).
- **`GET /api/v1/feed`** (`US3.5`): Fan-out-on-read timeline feed.
  - *Query Params:* `mode` (`"following"` | `"global"`, default `"following"`), `limit` (1–100, default 20), `offset` (default 0).
  - *Auth:* Required (`401`) for `mode="following"`, optional/public for `mode="global"`.
  - *Response:* `200 OK` $\rightarrow$ `FeedResponse`.

---

## 5. Frontend UI/UX Specifications

### 5.1 Community Home Feed (`frontend/src/pages/Home.tsx` & `frontend/src/components/FeedCard.tsx`)
1. **Feed Tab Switcher:** Dual-tab navigation between `[ Following ]` (authenticated followed creators) and `[ Global Community ]` (all public dish posts).
2. **Feed Post Card (`FeedCard.tsx`):**
   - Author header displaying avatar (or initial badge), username, formatted publication date, and `<FollowButton />`.
   - Dish photo media block (`loading="lazy"`) and formatted caption.
   - Linked recipe chip linking directly to `/recipes/:id` with cook time and difficulty badge.
   - Social action footer integrating `<LikeButton />`, Comments trigger button (opening `<CommentDrawer />`), and `<BookmarkButton />`.

### 5.2 Interactive Heart Like Button (`frontend/src/components/LikeButton.tsx` — `US3.3.4`)
1. Accessible button (`aria-pressed`, `aria-label`) displaying animated heart state and live `likes_count`.
2. **Optimistic Toggle:** Immediately flips liked state and adjusts count on click before awaiting `togglePostLike(postId)`.
3. **Failure & Auth Handling:** Rolls back state cleanly and displays error feedback on API failure; guards against rapid double clicks while in-flight.

### 5.3 Slide-Out Comment Thread Drawer (`frontend/src/components/CommentDrawer.tsx` — `US3.3.5`)
1. Opens on click (`isOpen`) and dismisses via close button or `Escape` key.
2. Fetches chronological thread via `getPostComments(postId)` with loading, empty, and error states.
3. Sticky composer form with character validation (1–1000 chars), whitespace guard, duplicate-submit ref lock, optimistic UI feedback, and input restoration on error rollback.

### 5.4 Bookmark Button & Profile Saved Posts (`BookmarkButton.tsx` & `Profile.tsx` — `US3.4`)
1. Optimistic bookmark toggle calling `togglePostBookmark(postId)` with rollback on error.
2. `"Saved Posts"` tab on `Profile.tsx` fetching `/api/v1/users/me/saved-posts`, displaying a responsive card grid where unbookmarking updates the grid immediately.

### 5.5 Follow Button (`frontend/src/components/FollowButton.tsx` — `US3.5.4`)
1. Queries follow state and counts, suppresses rendering for the user's own posts/profile (`currentUserId === targetUserId`), and supports optimistic toggle updates.

### 5.6 Author Lifecycle Controls (`PostActions.tsx` & `PostEditModal.tsx` — `US3.2`)
1. `PostActions`: Renders author-only Edit/Delete action menu (hidden from visitors and non-authors) with delete confirmation and callback notifications.
2. `PostEditModal`: Prefills caption, media URL, media type, and linked recipe, validates inputs, submits `PUT /api/v1/posts/{id}`, and closes on cancel without mutating state.

---

## 6. Verification & Automated Test Matrix

| Test Suite | Layer | Scope & Target Verification |
| :--- | :---: | :--- |
| `backend/tests/test_US3_1_1.py` | Backend ORM | `Post` model fields, defaults, timestamps, `SET NULL` recipe link, `CASCADE` user delete |
| `backend/tests/test_US3_1_2.py` | Backend API | `POST /api/v1/posts` & `GET /api/v1/posts/{id}`, auth guard, 404 recipe check, validation |
| `backend/tests/test_US3_2_1.py` | Backend API | `PUT /api/v1/posts/{id}` & `DELETE /api/v1/posts/{id}`, author-only 403 enforcement, validation |
| `backend/tests/test_US3_2_4.py` | Backend API | Post edit validation, cascade cleanup of likes/comments/bookmarks, recipe preservation |
| `backend/tests/test_US3_3_1_likes_comments.py` | Backend ORM | `PostLike` unique constraint, `PostComment` ordering, cascade deletes |
| `backend/tests/test_US3_3_2_like_toggle.py` | Backend API | `POST /api/v1/posts/{id}/like` auth (401), 404, toggle on/off, multi-user count isolation |
| `backend/tests/test_US3_3_3_comments.py` | Backend API | `GET/POST /posts/{id}/comments`, `DELETE /comments/{id}`, pagination, validation, author/admin RBAC |
| `backend/tests/test_Bookmark.py` | Backend API | Bookmark toggle idempotency, user saved-posts listing, deleted post cascade |
| `backend/tests/test_follows.py` | Backend API | Follow/unfollow toggle, self-follow 400 block, follower/following counts |
| `backend/tests/test_feed.py` | Backend API | Following vs. Global feed modes, reverse-chronological sorting, pagination |
| `frontend/src/test/LikeButton.test.tsx` | Frontend UI | Optimistic like toggle, API sync, rollback on failure, accessibility (12 tests) |
| `frontend/src/test/CommentDrawer.test.tsx` | Frontend UI | Drawer open/close, Escape dismissal, comment fetch, authoring, rollback (10 tests) |
| `frontend/src/test/PostActions.test.tsx` | Frontend UI | Author-only post action menu visibility, edit trigger, delete confirmation |
| `frontend/src/test/PostEditModal.test.tsx` | Frontend UI | Prefilled edit form fields, cancel without writes, update submission |
| `frontend/src/test/FollowButton.test.tsx` | Frontend UI | Follow/unfollow toggle, self-button hiding, error handling (11 tests) |
| `frontend/src/test/feed.test.tsx` | Frontend UI | Home feed tab switching, empty following state, card rendering (6 tests) |
