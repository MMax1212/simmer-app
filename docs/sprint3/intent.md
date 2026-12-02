# Intent: Simmer Sprint 3 — Community Feed, Dish Posts, Engagement, Bookmarks & Following

**Author:** Team Simmer (Product Owner: Maximo Mora, Scrum Master: Ulises Diaz)  
**Status:** Approved  
**Date:** 2026-11-07  
**Target Milestone / Branch:** `sprint-3-social-feed` (CMPS 115 Sprint 3)  
**Reference Docs:** [Sprint_Plan_3.md](./Sprint_Plan_3.md), [Release_Plan_v1.1.md](../Release_Plan_v1.1.md), [Architecture_Design.md](../Architecture_Design.md)

---

## 1. Problem Statement
Sprints 1 and 2 established Simmer's personal culinary workspace: users can register and manage accounts, publish structured recipes with ingredients, kitchen tools, and tags, search the recipe catalog, and track personal cooking history. However, Simmer remains an isolated single-player recipe notebook rather than a community platform:

1. **No Community Dish Sharing:** Users cannot share casual food photos, cooking wins, reviews, or short videos linked back to a recipe.
2. **No Post Lifecycle Controls:** Authors cannot edit post captions/media or remove unwanted posts after publishing.
3. **No Social Feedback Loop:** Cooks have no way to like posts or discuss dishes with fellow community members through threaded comments.
4. **No Personal Inspiration Collection:** Users cannot bookmark favorite community posts into a "Saved Posts" library for later reference.
5. **No Social Graph or Personalized Timeline:** Users cannot follow creators they admire or view a curated feed of posts from followed cooks.
6. **Sprint 4 Preparation Gap:** Before implementing Sprint 4's multi-recipe grocery checklist generator (`US4.2`), the team must prototype ingredient name normalization and fractional unit math in an exploratory spike (`SPK-3.1`).

---

## 2. Proposed Outcomes & Success Metrics
1. **Publish Community Food Posts (`US3.1` — 5 pts):** Authenticated users can publish dish posts containing photos or videos, captions, and optional linked recipes, and view individual posts and feed cards displaying author and recipe metadata.
2. **Edit & Delete Posts (`US3.2` — 3 pts):** Post authors can update editable post fields (`PUT /api/v1/posts/{id}`) or permanently delete their posts (`DELETE /api/v1/posts/{id}`) with cascade cleanup of likes, comments, and bookmarks while leaving any linked recipe intact.
3. **Likes & Comments (`US3.3` — 5 pts | Feature Lead: Maximo Mora):** Users can atomically toggle likes on posts with instant optimistic UI feedback (`LikeButton`), view chronological comment threads, author new comments inside a slide-out drawer (`CommentDrawer`), and delete comments (author or admin).
4. **Bookmark / Save Posts (`US3.4` — 3 pts):** Users can toggle bookmarks on community posts (`BookmarkButton`) and view their saved collection under a dedicated "Saved Posts" tab on their Profile page.
5. **Follow Users & Timeline Feed (`US3.5` — 3 pts):** Users can follow/unfollow other home cooks (`FollowButton`) and switch between "Following" and "Global Community" feed streams powered by the fan-out-on-read architecture recommended in `SPK-2.1`.
6. **Grocery Checklist Algorithm Spike (`SPK-3.1` — 2 pts):** Working algorithmic prototypes and technical recommendations for ingredient stemming/normalization and fractional unit arithmetic ready for Sprint 4 (`US4.2`).
7. **Zero Regression & Automated Verification:** Maintain a 100% pass rate across all existing Sprint 1–2 tests alongside comprehensive Pytest and Vitest suites covering every Sprint 3 acceptance criterion.

---

## 3. Non-Goals (Out of Scope for Sprint 3)
- **Do NOT build multi-recipe grocery checklist generation UI/API:** Only the `SPK-3.1` algorithmic research spike is in scope; production grocery lists (`US4.2`) are reserved for Sprint 4.
- **Do NOT implement username friend search or trending ranking algorithms:** Reserved for Sprint 4 (`US4.1`, `US4.3`).
- **Do NOT integrate external cloud blob storage (S3/Cloudinary) or transcoding:** Posts store validated media URLs/paths rather than provisioning third-party upload infrastructure.
- **Do NOT build direct messaging, push notifications, or follower recommendation carousels:** Deferred to Sprint 4 or post-MVP backlog items (`PB-04`, `PB-05`).

---

## 4. Guiding Principles & Trade-offs
- **Fan-Out-On-Read Feed Delivery (`SPK-2.1`):** Following feeds are served via indexed SQL subqueries joining `posts` and `user_follows` ordered by `(created_at DESC, id DESC)`. This avoids write amplification and stale cache synchronization complexity for Sprint 3's scale.
- **Standalone Likes/Comments Engagement & Optimistic UI:** `LikeButton`, `CommentDrawer`, and `BookmarkButton` apply immediate optimistic UI state updates and cleanly roll back on network or server errors.
- **Strict Ownership & Non-Destructive Recipe Links:** Deleting a `Post` cascades to child engagement records (`post_likes`, `post_comments`, `saved_posts`), while deleting a linked `Recipe` uses `ON DELETE SET NULL` on `posts.recipe_id` so community posts survive recipe removal.
- **Non-Destructive Sequential Migrations:** All schema additions (`0005` through `0009`) chain cleanly on top of Sprint 2 migrations without resetting existing user or recipe data.

---

## 5. Affected Users & Systems
- **Users:** Home cooks sharing dishes, followers curating their personal cooking feed, community commenters, and moderators/admins.
- **Backend Codebase (`backend/`):**
  - `app/models/`: `post.py` (`Post`), `post_like.py` (`PostLike`), `post_comment.py` (`PostComment`), `saved_post.py` (`SavedPost`), `user_follow.py` (`UserFollow`), `user.py`, `recipe.py`.
  - `app/schemas/`: `post.py` (`PostCreate`, `PostUpdate`, `PostResponse`, `LikeToggleResponse`, `CommentCreate`, `CommentOut`), `feed.py` (`FeedResponse`, `FeedPostOut`, `FeedPostAuthor`, `FeedPostRecipe`), `user.py` (`FollowToggleResponse`).
  - `app/api/`: `posts.py` (post CRUD, like toggle, comment CRUD, bookmark toggle), `feed.py` (`GET /api/v1/feed`), `users.py` (`GET /api/v1/users/me/saved-posts`, `GET/POST /api/v1/users/{id}/follow`).
  - `migrations/versions/`: `0005_create_posts_table.py`, `0007_post_likes_and_comments.py`, `0008_saved_posts.py`, `0009_user_follows.py`.
- **Frontend Codebase (`frontend/src/`):**
  - `components/`: `FeedCard.tsx`, `LikeButton.tsx`, `CommentDrawer.tsx`, `BookmarkButton.tsx`, `FollowButton.tsx`.
  - `pages/`: `Home.tsx` (Global / Following feed switcher), `Profile.tsx` (Saved Posts tab & post creation).
  - `services/api.ts`: API client methods and TypeScript contracts for posts, likes, comments, bookmarks, follows, and feed.

---

## 6. Constraints & Guardrails
- **Authentication & Authorization:**
  - Unauthenticated requests to mutations (`POST/PUT/DELETE` posts, likes, comments, bookmarks, follows) and the `following` feed mode must return HTTP `401 Unauthorized` with `WWW-Authenticate`.
  - Editing or deleting a post is strictly limited to the post author (`post.author_id == current_user.id`, else HTTP `403 Forbidden`).
  - Deleting a comment is restricted to the comment author (`comment.user_id == current_user.id`) or an administrator (`user.role == "admin"`), else HTTP `403 Forbidden`.
- **Duplicate Prevention & Graph Integrity:**
  - `post_likes` enforces `UniqueConstraint("user_id", "post_id")` so each user holds at most one like per post.
  - `saved_posts` enforces `UniqueConstraint("user_id", "post_id")` so bookmarks remain idempotent toggles.
  - `user_follows` uses composite primary key `(follower_id, following_id)` plus `CheckConstraint("follower_id != following_id")` and endpoint guard rejecting self-follows (`400 Bad Request`).
- **Content & Input Validation:**
  - Captions (1–2000 chars) and comment bodies (1–1000 chars) reject empty or whitespace-only payloads with HTTP `422 Unprocessable Entity`.
  - `media_type` is restricted to `"image"` or `"video"`.

---

## 7. High-Level Failure Behaviors
- **Missing Target Resource:** Operating on a nonexistent post, linked recipe, comment, or user returns HTTP `404 Not Found` with a clear `detail` message (`"Post not found"`, `"Comment not found"`, `"Linked recipe not found"`, `"User not found"`).
- **Optimistic Interaction Failure:** When a like, comment submission, bookmark toggle, or follow API call fails, the UI reverts to its previous state and displays a readable inline error without crashing or losing unsent comment draft text.
- **Empty Following Feed:** When a user follows no creators or followed users have not posted yet, the Following feed renders an informative empty state prompting them to browse the Global Community feed or follow chefs.
- **Double-Submit Protection:** Interactive toggle buttons (`LikeButton`, `BookmarkButton`, `FollowButton`, comment submit) guard against duplicate concurrent in-flight requests.

---

## 8. High-Level Acceptance Scenarios
- **Scenario 1 (Publish & Link a Dish Post — `US3.1`):**
  - *Given* an authenticated home cook with an existing recipe,
  - *When* they submit `POST /api/v1/posts` with a caption, food photo URL, and `recipe_id`,
  - *Then* the post is persisted and appears on the community feed with an interactive chip linking to that recipe.
- **Scenario 2 (Edit & Delete Owned Post — `US3.2`):**
  - *Given* a post author viewing their published post,
  - *When* they update the caption via `PUT /api/v1/posts/{id}` or delete it via `DELETE /api/v1/posts/{id}`,
  - *Then* edits persist with an updated timestamp, deletions cascade to child likes/comments/bookmarks while preserving any linked recipe, and other users attempting modification receive HTTP `403`.
- **Scenario 3 (Like Toggle & Real-Time Comments — `US3.3`):**
  - *Given* an authenticated user viewing a `FeedCard`,
  - *When* they click the Heart button (`LikeButton`) and open the `CommentDrawer` to post a comment,
  - *Then* the heart toggles optimistically and persists via `POST /api/v1/posts/{id}/like`, comments load chronologically via `GET /api/v1/posts/{id}/comments`, and the new comment saves with HTTP `201`.
- **Scenario 4 (Bookmark to Profile Collection — `US3.4`):**
  - *Given* an authenticated user who bookmarks a dish post,
  - *When* they navigate to their Profile page and open the "Saved Posts" tab,
  - *Then* the bookmarked post renders in their saved grid and can be unbookmarked directly.
- **Scenario 5 (Follow Creators & Filter Feed — `US3.5`):**
  - *Given* User A follows User B via `FollowButton`,
  - *When* User A opens the Home feed on the "Following" tab,
  - *Then* posts authored by User B appear in reverse-chronological order while posts from unfollowed users appear only on the "Global Community" tab.

---

## 9. Open Questions & Technical Spikes
- **SPK-3.1 (Benjamin Ong):** Research and prototype ingredient name normalization/stemming (e.g., `"chopped garlic"` / `"garlic cloves"` $\rightarrow$ `"garlic"`) and fractional unit conversion math (cups, tablespoons, teaspoons, grams, ounces) to de-risk Sprint 4's `US4.2` grocery checklist generator.
