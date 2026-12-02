# System Architecture Design — Simmer

**Project Name:** Simmer — Cooking Social Media Web Application  
**Course:** CSE 115a / CMPS 115 — Software Engineering & Methodology  
**Document Revision:** 2.0  
**Date:** December 1, 2026  
**Authors:** Team Simmer (Maximo Mora, Bryan Moreno, Ulises Diaz, John Weaver, Benjamin Ong)  

---

## 1. Architectural Style & Overview

Simmer employs a **Three-Tier Layered Client-Server Architecture** utilizing a decoupled frontend and backend communicating over stateless RESTful HTTP APIs with JSON payloads:

1. **Presentation Tier (Frontend):** Single Page Application (SPA) built with **React 18**, **TypeScript**, and **Vite** (configured with Tailwind CSS and a local `/api` dev proxy).
2. **Application / Business Logic Tier (Backend):** REST API service powered by **Python 3.11+**, **FastAPI**, and **Pydantic Settings**.
3. **Data Tier (Persistence):** Relational database managed via **SQLAlchemy 2.0 ORM** and **Alembic** migrations (**SQLite** `simmer.db` for local development, with **PostgreSQL** connection pooling and SSL configuration ready in `config.py` / `docker-compose.staging.yml` for future cloud deployment).

> **Media & Deployment Scope Note:** Direct media upload integration with **Cloudinary** and live cloud staging deployment are planned for future release, as the team did not complete cloud storage integration or live deployment within the course timeline. In the current build, recipe photos, post media, and profile avatars are stored as URL strings (`image_url`, `avatar_url`), and the application runs locally via Vite (`:5173`) and Uvicorn (`:8000`).

```mermaid
flowchart TD
    subgraph ClientTier ["1. Presentation Tier (Client Browser)"]
        UI["React SPA (TypeScript + Vite)"]
        Context["AuthProvider & Local Component State"]
        APIService["Centralized Fetch Client (services/api.ts)"]
        UI --> Context --> APIService
    end

    subgraph ServerTier ["2. Application Tier (Python / FastAPI)"]
        ReverseProxy["Vite Dev Proxy (:5173 -> :8000) / Planned Nginx Gateway"]
        AuthDeps["JWT & Live DB RBAC Dependencies (api/deps.py)"]
        Routers["API Routers (/auth, /users, /recipes, /posts, /feed, /grocery-list, /admin)"]
        ServiceLayer["Domain Services (trending, recommendations, grocery)"]
        ORM["SQLAlchemy 2.0 ORM + Alembic Migrations"]

        ReverseProxy --> AuthDeps
        AuthDeps --> Routers
        Routers --> ServiceLayer
        Routers --> ORM
        ServiceLayer --> ORM
    end

    subgraph DataTier ["3. Data & Planned External Services"]
        DB[("Relational Database\nSQLite (Local) / PostgreSQL (Staging Config)")]
        Cloudinary[("Cloudinary Media Storage\n[Planned / Future Integration]")]
    end

    APIService -- "HTTP / JSON REST Calls" --> ReverseProxy
    ORM <--> DB
    ServiceLayer -. "Future Media Uploads" .-> Cloudinary
```

---

## 2. Frontend Subsystem Architecture (TypeScript / React)

The frontend keeps a flat, modular directory layout under `frontend/src/` isolating route pages, reusable UI components, global auth context, and a single typed API client:

```text
frontend/src/
├── components/                # Reusable UI widgets & feature controls
│   ├── Navbar.tsx             # Global navigation & user search bar
│   ├── ProtectedRoute.tsx     # Auth & admin route guard
│   ├── UserSearchInput.tsx    # Debounced chef search dropdown
│   ├── SuggestedCooksCarousel.tsx
│   ├── RecipeCard.tsx, DiscoveryRecipeCard.tsx, RecipeBadges.tsx
│   ├── TrendingCarousel.tsx, RecommendedRecipes.tsx
│   ├── QuickFilterPresets.tsx, DietaryFilterDrawer.tsx, DiscoveryEmptyState.tsx
│   ├── FeedCard.tsx, PostActions.tsx, PostEditModal.tsx
│   ├── LikeButton.tsx, BookmarkButton.tsx, FollowButton.tsx, CommentDrawer.tsx
│   ├── AddToGroceryModal.tsx, TagInput.tsx, ErrorMessage.tsx
├── pages/                     # Top-level route targets (App.tsx)
│   ├── Home.tsx               # Tabbed Following/Global feed & recipe discovery
│   ├── RecipesPage.tsx        # Multi-facet recipe search & filtering
│   ├── RecipeDetail.tsx       # Recipe instructions, cooking log, grocery modal & comments
│   ├── RecipeForm.tsx         # Create & edit structured recipes
│   ├── MyRecipes.tsx          # Authenticated chef's published recipes
│   ├── PostCreate.tsx         # Create community food posts
│   ├── FindFriends.tsx        # Chef directory (/friends)
│   ├── GroceryPage.tsx        # Interactive aisle-sorted grocery checklist
│   ├── Profile.tsx            # Authenticated profile, cooking history & saved posts
│   ├── Login.tsx, Register.tsx, Admin.tsx
├── context/
│   ├── auth.ts                # AuthContext interface & useAuth hook
│   └── AuthProvider.tsx       # Token & session state management
├── services/
│   └── api.ts                 # Shared fetch client, Bearer token injection & TypeScript DTOs
└── App.tsx                    # React Router route configuration
```

### Component Interaction Flow
```mermaid
flowchart LR
    Page["Page Component\n(e.g., RecipeDetail.tsx)"]
    Context["Auth Context & State\n(useAuth)"]
    Service["Typed API Client\n(services/api.ts)"]
    Backend["FastAPI Backend\n(/api/v1/recipes/{id})"]

    Page --> Context
    Page --> Service
    Service -- "fetch with Bearer Token" --> Backend
```

---

## 3. Backend Subsystem Architecture (Python / FastAPI)

The backend uses FastAPI routers paired with Pydantic validation schemas, SQLAlchemy 2.0 ORM models, and dedicated domain services for algorithmic and aggregation workflows:

```text
backend/app/
├── api/                       # FastAPI Routers (mounted directly with /api/v1 prefixes)
│   ├── deps.py                # DB session, JWT decoding, CurrentUser, OptionalUser & AdminUser
│   ├── auth.py                # /api/v1/auth (register, login, token, me)
│   ├── users.py               # /api/v1/users (profile, cooking-history, saved-posts, follow, search, suggested)
│   ├── recipes.py             # /api/v1/recipes (CRUD, search, complete log, recipe comments)
│   ├── discovery.py           # /api/v1/recipes (trending, recommended)
│   ├── posts.py               # /api/v1/posts & /api/v1/comments (CRUD, like, bookmark, comments)
│   ├── feed.py                # /api/v1/feed (tabbed following & global activity feed)
│   ├── grocery.py             # /api/v1/grocery-list & /api/v1/grocery-items
│   └── admin.py               # /api/v1/admin (user moderation, status, audit-logs, stats)
├── core/
│   ├── config.py              # Pydantic Settings, DB pool settings & environment validation
│   ├── security.py            # Argon2 password hashing (+ legacy bcrypt verification) & PyJWT
│   └── database.py            # SQLAlchemy engine, connection pooling & health probe
├── models/                    # SQLAlchemy 2.0 ORM Entities
│   ├── user.py, recipe.py, recipe_comment.py, completed_recipe.py
│   ├── post.py, post_like.py, post_comment.py, saved_post.py
│   ├── user_follow.py, grocery.py, audit.py
├── schemas/                   # Pydantic v2 Request/Response DTOs
│   ├── user.py, recipe.py, post.py, feed.py
│   ├── discovery.py, grocery.py, admin.py, audit.py
├── services/                  # Business Logic Layer (Algorithmic & Aggregation Modules)
│   ├── trending.py            # Time-decayed recipe popularity scoring
│   ├── recommendations.py     # Personalized recipe ranking from user preferences & history
│   └── grocery.py             # Ingredient aggregation & supermarket department classification
└── main.py                    # FastAPI app, CORS, validation error handler & /api/health checks
```

> **Architectural Pattern Note:** Complex multi-table logic (`trending`, `recommendations`, `grocery`) is isolated inside `app/services/`, while standard CRUD endpoints (`auth`, `users`, `recipes`, `posts`, `admin`) execute SQLAlchemy queries directly inside the router handlers for simplicity.

---

## 4. Database Schema & Entity-Relationship Architecture

Schema evolution is tracked via **12 Alembic migrations** (`0001_legacy_baseline` through `0012_recipe_comments`):

```mermaid
erDiagram
    USERS ||--o{ RECIPES : "authors"
    USERS ||--o{ POSTS : "publishes"
    USERS ||--o{ POST_COMMENTS : "writes on posts"
    USERS ||--o{ RECIPE_COMMENTS : "writes on recipes"
    USERS ||--o{ POST_LIKES : "likes"
    USERS ||--o{ SAVED_POSTS : "bookmarks"
    USERS ||--o{ USER_FOLLOWS : "follower / following"
    USERS ||--o{ COMPLETED_RECIPES : "logs"
    USERS ||--o{ GROCERY_LISTS : "owns"
    USERS ||--o{ ADMIN_AUDIT : "moderates / targets"

    RECIPES ||--o{ RECIPE_INGREDIENTS : "contains"
    RECIPES ||--o{ RECIPE_STEPS : "consists of"
    RECIPES ||--o{ RECIPE_TOOLS : "requires"
    RECIPES ||--o{ RECIPE_TAGS : "tagged with"
    TAGS ||--o{ RECIPE_TAGS : "applied to"
    RECIPES ||--o{ RECIPE_COMMENTS : "receives"
    RECIPES ||--o{ COMPLETED_RECIPES : "logged in"
    RECIPES ||--o{ POSTS : "linked from (SET NULL)"
    RECIPES ||--o{ GROCERY_ITEMS : "sourced from (SET NULL)"

    POSTS ||--o{ POST_COMMENTS : "receives"
    POSTS ||--o{ POST_LIKES : "receives"
    POSTS ||--o{ SAVED_POSTS : "bookmarked in"

    GROCERY_LISTS ||--o{ GROCERY_ITEMS : "contains"
```

Key tables implemented in SQLAlchemy:
* **Identity & Moderation:** `users` (`id`, `email`, `username`, `hashed_password`, `role`, `is_active`, `bio`, `avatar_url`, `culinary_preferences`, `created_at`), `admin_audit`
* **Recipes & Organization:** `recipes`, `recipe_ingredients`, `recipe_steps`, `recipe_tools`, `tags`, `recipe_tags`, `completed_recipes`, `recipe_comments`
* **Social Feed & Graph:** `posts` (`author_id`, `recipe_id`, `caption`, `image_url`, `media_type`, `created_at`, `updated_at`), `post_comments` (`post_id`, `user_id`, `content`, `created_at`), `post_likes`, `saved_posts`, `user_follows`
* **Meal Planning:** `grocery_lists`, `grocery_items`

---

## 5. Security Architecture & Authentication Workflow

1. **Password Security:** New passwords are salted and hashed using **Argon2** (`argon2-cffi`). Existing legacy `$2*` **bcrypt** hashes remain verifiable and are automatically re-hashed to Argon2 upon successful login.
2. **Access Tokens:** Signed with **PyJWT** (`HS256`, `SECRET_KEY`), encoding `sub` (user ID) and `exp` (24 hours / 1,440 minutes by default).
3. **Live Database RBAC & Account Status Checks:** Rather than embedding a static `role` in the JWT, `deps.py` resolves the live `User` row on each protected request, verifying `is_active` and checking `user.role == "admin"` for moderation routes.
4. **CORS Configuration:** Configured in `core/config.py` for `http://localhost:5173`, `http://127.0.0.1:5173`, `http://localhost:80`, and `http://localhost`.

```mermaid
sequenceDiagram
    autonumber
    actor User as User Browser
    participant API as FastAPI Backend (/api/v1/auth)
    participant DB as Database
    participant Protected as Protected Endpoint (/api/v1/users/me/saved-posts)

    User->>API: POST /api/v1/auth/login {username_or_email, password}
    API->>DB: Query user by email or username
    DB-->>API: User record (with Argon2/bcrypt hash)
    API->>API: Verify password hash (& upgrade legacy bcrypt to Argon2)
    API-->>User: 200 OK {access_token: "jwt_token_here", token_type: "bearer"}

    Note over User,Protected: Subsequent Authenticated Requests
    User->>Protected: GET /api/v1/users/me/saved-posts (Header: Authorization: Bearer <jwt>)
    Protected->>DB: Decode JWT sub & load live active User row
    DB-->>Protected: Active User
    Protected-->>User: 200 OK [Saved Posts Data]
```

---

## 6. RESTful API Endpoint Architecture

| Subsystem | Method | Endpoint Path | Auth Required | Description |
| :--- | :---: | :--- | :---: | :--- |
| **Health** | `GET` | `/api/health`, `/api/health/db` | No | App liveness & DB connection/latency diagnostic |
| **Authentication** | `POST` | `/api/v1/auth/register` | No | Creates a new user account |
| **Authentication** | `POST` | `/api/v1/auth/login` | No | Authenticates username/email + password, returns JWT |
| **Authentication** | `GET` | `/api/v1/auth/me` | Yes | Retrieves authenticated user profile |
| **Users & Social** | `PUT` | `/api/v1/users/me` | Yes | Updates bio, avatar URL, culinary preferences |
| **Users & Social** | `GET` | `/api/v1/users/{username}` | No | Retrieves public user profile |
| **Users & Social** | `GET` | `/api/v1/users/search`, `/suggested` | Optional | Chef search & suggested cooks recommendations |
| **Users & Social** | `POST` / `GET` | `/api/v1/users/{user_id}/follow` | POST: Yes / GET: Optional | Toggle follow status or retrieve follower counts |
| **Users & Social** | `GET` | `/api/v1/users/me/cooking-history`, `/saved-posts` | Yes | Personal cooking log & bookmarked community posts |
| **Recipes** | `GET` / `POST` | `/api/v1/recipes` | GET: No / POST: Yes | Multi-facet search/filter or create structured recipe |
| **Recipes** | `GET` | `/api/v1/recipes/my-recipes` | Yes | Lists authenticated author's recipes |
| **Recipes** | `GET` | `/api/v1/recipes/trending`, `/recommended` | Optional | Trending & personalized discovery feeds |
| **Recipes** | `GET` / `PUT` / `DELETE` | `/api/v1/recipes/{id}` | PUT/DEL: Owner/Admin | Read, replace, or delete a recipe |
| **Recipes** | `POST` | `/api/v1/recipes/{id}/complete` | Yes | Logs recipe completion with notes & 1–5 rating |
| **Recipes** | `GET` / `POST` / `DELETE` | `/api/v1/recipes/{id}/comments` | GET: No / POST/DEL: Yes | Read, post, or delete recipe comments |
| **Posts & Feed** | `GET` | `/api/v1/feed?mode=following\|global` | Following: Yes / Global: No | Following-only or global community post stream |
| **Posts & Feed** | `POST` / `GET` / `PUT` / `DELETE` | `/api/v1/posts`, `/api/v1/posts/{id}` | POST/PUT/DEL: Yes | Create, read, edit, or delete food posts |
| **Posts & Feed** | `POST` | `/api/v1/posts/{id}/like`, `/bookmark` | Yes | Toggle post like or bookmark |
| **Posts & Feed** | `GET` / `POST` / `DELETE` | `/api/v1/posts/{id}/comments` | GET: No / POST/DEL: Yes | Read, add, or delete comments on community posts |
| **Grocery** | `POST` / `GET` | `/api/v1/grocery-list/generate`, `/grocery-list` | Yes | Generate or fetch consolidated grocery checklist |
| **Grocery** | `POST` / `PATCH` / `DELETE` | `/api/v1/grocery-items`, `/grocery-items/{id}` | Yes | Add, toggle/edit, or remove checklist items |
| **Admin** | `GET` / `PATCH` | `/api/v1/admin/users`, `/users/{id}/status` | Admin Only | List users or toggle active status/role |
| **Admin** | `GET` | `/api/v1/admin/audit-logs`, `/stats` | Admin Only | Inspect moderation audit logs & system metrics |

---

## 7. Technology Tradeoffs & Architectural Decisions

| Decision | Chosen Approach | Alternatives Considered | Rationale |
| :--- | :--- | :--- | :--- |
| **Backend Framework** | **FastAPI** | Flask, Django | Provides automatic Pydantic v2 validation, dependency injection, and auto-generated Swagger/OpenAPI docs (`/docs`). |
| **Frontend Framework** | **React + Vite + TS** | Next.js, Plain HTML/JS | Fast HMR, built-in `/api` dev proxy, and type-safe contracts via `services/api.ts`. |
| **Database ORM** | **SQLAlchemy 2.0 + Alembic** | Raw SQL, Tortoise ORM | Enables zero-code switching between local SQLite (`simmer.db`) and staged PostgreSQL (`normalized_database_url` + pooling). |
| **Media & Deployment** | **URL Strings & Local Dev (Cloudinary + Cloud Staging Planned)** | Immediate Cloudinary / AWS S3 upload & Cloud Deploy | Deferred third-party media upload integration and live cloud deployment due to project timeline constraints; existing `image_url`/`avatar_url` columns and `docker-compose.staging.yml` are structured for future integration. |
| **Repository Pattern** | **Monorepo** | Polyrepo | Keeps `/frontend`, `/backend`, and `/docs` synchronized across a 5-person student team. |
