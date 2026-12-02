# Test Plan and Report

**Document Name:** Test Plan and Report  
**Product Name:** Simmer — Cooking Social Media Web Application  
**Team Name:** Team Simmer (Maximo Mora, Bryan Moreno, Ulises Diaz, John Weaver, Benjamin Ong)  
**Date:** December 1, 2026  

---

## 1. User Stories Covered

All Sprint 1–4 User Stories and post-Sprint UI/workflow updates merged into `main` (`494d925`) are covered below:

- **A. US1.1 — Account Registration & Login:** As a user, I want to register for a personal account and log in so that I can securely access personalized features.
- **B. US1.2 — Admin Account & RBAC Dashboard:** As an administrator, I want an admin role and dashboard with KPI metrics and audit logs so that I can review user accounts, filter roles/statuses, change roles, and deactivate or reactivate users.
- **C. US1.3 — User Profile Management:** As a user, I want to edit my profile (bio, avatar image/URL, normalized culinary preferences) so that my culinary identity is current and personalizes my recommendations.
- **D. US1.4 & US1.5 — Recipe Authoring, Editing & Library Management:** As a user, I want to create, view, edit (including suggested prep/cook time chips and step reordering), and delete recipes in my personal recipe library so that I can manage my favorite dishes.
- **E. US2.1 — Categorization & Dietary/Occasion Tags:** As a user, I want to categorize recipes by cuisine, meal type, difficulty, and `#hashtag` tags so that my collection stays organized.
- **F. US2.2 & US4.4 — Recipe Search & Multi-Facet Dietary Filtering:** As a user, I want to search recipes by keyword and filter by dietary tags, cuisines, and quick presets so that I find meals tailored to my needs.
- **G. US2.3 — Cooking Log & History:** As a user, I want to log recipes I have cooked with notes and a 1–5 rating so that I can track my cooking history.
- **H. US2.4 — Structured Ingredients & Kitchen Tools:** As a user, I want to specify structured ingredients (amount, unit, name) and required kitchen tools so that I know what is needed before cooking.
- **I. US3.1 & Media Upload — Publish Community Food Posts:** As a user, I want to publish food posts with uploaded photos or media URLs, captions, and an optional attached created or saved recipe so that I can share my culinary creations.
- **J. US3.2 — Edit & Delete Community Posts:** As a user, I want to edit or delete my own community posts so that I can fix mistakes or remove unwanted content.
- **K. US3.3 — Post Likes & Comments (+ Recipe Comments):** As a user, I want to like and comment on community posts and recipes so that I can engage with other creators.
- **L. US3.4 — Bookmark / Saved Posts & Recipes:** As a user, I want to bookmark both community posts and individual recipes into my Saved Posts tab on Profile so that I can revisit inspiring dishes later.
- **M. US3.5 — Follow Users & Tabbed Home Feed:** As a user, I want to follow other cooks so their posts appear in my Following Feed alongside the Global Community Feed.
- **N. US4.1 — Chef Search, Suggested Cooks & Public Profiles:** As a user, I want to search for chefs, browse suggested cooks, and view their public profiles and published recipes so that I can build my network.
- **O. US4.2 — Aggregated Grocery Checklist:** As a user, I want to generate and manage an aisle-sorted grocery checklist from recipes so that I know what to buy at the store.
- **P. US4.3 — Trending & Personalized Recommended Recipes:** As a user, I want to browse trending recipes, curated collections, and personalized recommendations so that I can discover new meal ideas.

---

## 2. System Test Scenarios

> **Status Key:** Automated unit/integration coverage is verified below (`537 / 537` passing after merging `origin/main` `494d925`). Mark each live browser scenario **`Pass`** or **`Fail`** during final release walkthrough verification against running servers (`:5173` + `:8000`).

### Scenario 1: Register Account & Configure Profile — US1.1, US1.3 (`[Pass / Fail]`)
1. Open Simmer (`http://localhost:5173`) and click **`Sign up`** (`/register`).
2. Enter:
   - `Email` = `testchef@example.com`
   - `Username` = `testchef`
   - `Password` = `SimmerPass123!`
   - `Confirm password` = `SimmerPass123!`
   - Click **`Sign up`**.
3. User should be redirected to `/profile` logged in as `testchef`.
4. Under **Profile Settings**, enter `Bio` = `Home cook learning pasta`, check `Italian` under **Culinary preferences**, optionally upload or paste an `Avatar image URL`, and click **`Save profile`**.
5. User should see `"Profile saved."`, and reloading `/profile` should preserve both the bio and `Italian` preference.

### Scenario 2: Login & Session Validation — US1.1 (`[Pass / Fail]`)
1. Click **`Log out`**, then click **`Log in`** (`/login`).
2. Enter `Username or email` = `testchef` and `Password` = `SimmerPass123!`, then click **`Log in`**.
3. User should authenticate successfully and be redirected to `/recipes/my-recipes`.

### Scenario 3: Create Recipe with Categories, Time Chips, Reordered Steps, Ingredients & Tools — US1.4, US1.5, US2.1, US2.4 (`[Pass / Fail]`)
1. Click **`New Recipe`** (`/recipes/new`).
2. Enter:
   - `Title` = `Garlic Butter Pasta`
   - `Cuisine` = `Italian`, `Meal type` = `Dinner`, `Difficulty` = `easy`
   - Under **Prep (min)** and **Cook (min)** suggested time chips, click `15m` (prep) and `30m` (cook).
   - Ingredient 1: `Amount 1` = `200`, `Unit 1` = `g`, `Ingredient 1` = `pasta`
   - `Add tool` = `Large pot` (press Enter)
   - Tag = `#quick`
   - `Step 1` = `Toss pasta in garlic butter.`, click **`+ Add step`**, `Step 2` = `Boil the pasta until al dente.`, then click **`Move step 2 up`** (or drag Step 2 above Step 1) so boiling is Step 1.
   - Click **`Save recipe`**.
3. User should be navigated to `/recipes/{id}` showing heading `Garlic Butter Pasta`, uncropped dish hero container (if image provided), `#quick` tag badge, horizontally aligned `200 g pasta`, expandable `Required kitchen tools` (`Large pot`), and ordered steps `1. Boil the pasta until al dente.` followed by `2. Toss pasta in garlic butter.`.
4. Click **`Edit`**, update `Title` to `Classic Garlic Butter Pasta`, click **`Save recipe`**, then verify the updated heading displays; return to **`My Recipes`** (`/recipes/my-recipes`) and confirm the recipe persists across page reload.

### Scenario 4: Log Recipe as Cooked & View Cooking History — US2.3 (`[Pass / Fail]`)
1. On `/recipes/{id}`, click **`I Cooked This`**.
2. In the dialog, enter `Notes` = `Turned out rich and flavorful!`, select `5 stars`, and click **`Save cooking log`**.
3. User should see status message `"Saved to cooking history"`.
4. Navigate to **`Profile`** (`/profile`) and switch to the **`Cooking History`** tab.
5. `Classic Garlic Butter Pasta` should appear in the cooking history list with its rating and notes.

### Scenario 5: Comment & Delete Comment on a Recipe — US3.3 / Recipe Comments (`[Pass / Fail]`)
1. On `/recipes/{id}`, scroll to **Comments & Cooking Tips**.
2. Type `Used freshly grated parmesan on top!` into `"Add a comment"` and click **`Post Comment`**.
3. Comment should append immediately under the recipe attributed to `@testchef`.
4. Click **`Delete`** on the new comment.
5. Comment should be removed from the thread and remain absent after reload.

### Scenario 6: Search Recipes & Apply Dietary/Occasion Filters — US2.2, US4.4 (`[Pass / Fail]`)
1. Click **`Explore`** (`/recipes`).
2. Enter `Garlic` in the recipe search input and select cuisine `Italian` or tag `#quick` in the filters/presets.
3. Results should update to display matching recipes (`Classic Garlic Butter Pasta`).
4. Search an unmatched keyword (`zzzznonexistent`) and click reset/clear to verify the empty state and reset control work cleanly.

### Scenario 7: Trending, Curated Collections & Personalized Recipe Discovery — US4.3 (`[Pass / Fail]`)
1. Navigate to **`Home`** (`/`).
2. View **Explore Curated Collections** presets above the feed and scroll below to view **Trending** (with rank badges) and **Recommended** recipe carousels.
3. Click a curated collection preset (e.g., `Under 30 Mins` or `Plant-Based`) or recipe card.
4. Matching recipes should load, and clicking a card opens its `/recipes/{id}` detail page.

### Scenario 8: Publish Community Post with Media & Attached Recipe, Edit & Delete — US3.1, US3.2 (`[Pass / Fail]`)
1. Navigate to **`Profile`** (`/profile`) (or **`New Post`** in Navbar) and click **`Add post`** (`/posts/new`).
2. Click **`Attach a recipe`** and select `Classic Garlic Butter Pasta` from **`Recipe to attach`** (populated from your created/saved recipe library).
3. Enter `Caption` = `Homemade garlic pasta night!`, upload a photo from device (or enter a valid `Photo or video URL`), and click **`Publish post`**.
4. User should be redirected to `/` on the **Global Community Feed** with notice `"Post published to the community!"`, displaying the post card with its linked `Classic Garlic Butter Pasta` recipe badge/link.
5. Open the post's author actions menu, select **Edit**, update the caption to `Homemade garlic pasta night (extra parmesan)!`, and save; verify the card updates.
6. Open the actions menu again, choose **Delete**, confirm deletion, and verify the post card disappears.

### Scenario 9: Like, Comment & Bookmark Feed Posts & Recipes — US3.3, US3.4 (`[Pass / Fail]`)
1. On **`Home`** (`/`), switch to the **`Global Community Feed`** tab.
2. On a community post card:
   - Click the heart (**Like**) button and verify the heart activates and count increments by 1.
   - Click **`Comments`** to open the slide-out `CommentDrawer`, type `Looks delicious!`, and click **`Post`**. Verify the comment appends immediately.
   - Click **`Bookmark post`** on the post card.
3. Open a recipe detail page (`/recipes/{id}`) and click **`Bookmark recipe`** next to the recipe title; verify its state updates to **`Remove bookmark`** and persists after reload.
4. Navigate to **`Profile`** (`/profile`) and click the **`Saved Posts`** tab.
5. Both the bookmarked post and the bookmarked recipe (with **`View Recipe →`** link) should appear; clicking **`Remove bookmark`** removes the item cleanly.

### Scenario 10: Search Chefs, Follow, View Public Profile & Following Feed — US3.5, US4.1 (`[Pass / Fail]`)
1. Type another chef's username in the top Navbar search bar and select `@chef_name` from the dropdown.
2. User should navigate directly to `/users/{username}` showing their bio, follower stats, and published recipes.
3. Click **`Follow`** and verify the button changes to **`Following`** and follower count increments by 1.
4. Navigate to **`Find Friends`** (`/friends`) and verify the directory search filters chefs and reflects **`Following`**.
5. Navigate to **`Home`** (`/`), select **`Following Feed`**, and confirm posts from followed creators appear (and unfollowing hides them on refresh).

### Scenario 11: Generate & Manage Aggregated Grocery Checklist (+ Recipe Delete Notice) — US4.2, US1.4 (`[Pass / Fail]`)
1. Open `Classic Garlic Butter Pasta` (`/recipes/{id}`), click **`+ Add to Grocery List`**, and confirm adding its ingredients.
2. Click **`Grocery`** (`/grocery`) in the Navbar.
3. Verify `pasta (200 g)` appears grouped under its supermarket department.
4. Check off the item, edit an amount or add a custom item, reload `/grocery`, and confirm all changes persist.
5. *(Optional cleanup)* Return to `/recipes/{id}` for a disposable test recipe, click **`Delete`**, and verify redirect to **`My Recipes`** with confirmation banner (`Recipe deleted.`).

### Scenario 12: Admin Account Moderation, KPI Metrics, Audit Logs & RBAC Enforcement — US1.2 (`[Pass / Fail]`)
1. Log in as a standard (`role = "user"`) account and attempt to visit `/admin`; verify access is denied/redirected.
2. Log in as an administrator (`role = "admin"`) and visit **`Admin`** (`/admin`).
3. Verify the **Platform metrics** KPI cards (`Total Users`, `Active Users`, `Deactivated`, `Admins`, `Total Recipes`) render, and test **`Filter by role`** / **`Filter by status`** dropdowns.
4. Locate a non-admin user row in **`Admin: users`**, click **`Deactivate`**, verify status updates to `Deactivated`, and confirm that user cannot log in (`403`).
5. Click **`Reactivate`**, verify status returns to `Active`, and confirm the **Audit Log** section records the action and supports **`Filter audit logs by target ID`**.

---

## 3. Automated Unit, Integration & E2E Tests

Automated test suites on the release branch (`origin/main` commit `494d925`, verified on `docs/update-sprint-plans` at `5147b93`) live in the directories below. Run commands were executed directly in this workspace:

| Suite | Directory in Release Branch | Command to Run (Project Review) | Live Pass / Fail Count | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Backend Unit & API Integration Tests** | [`backend/tests/`](file:///Users/max/.gemini/antigravity/scratch/simmer/backend/tests) | `cd backend && .venv/bin/pytest -q` | **324 passed, 0 failed** | 2 warnings (Starlette `httpx` deprecation & SQLAlchemy identity warning in `test_follows.py`); includes `test_Bookmark.py` and `test_post_recipe_library.py` |
| **Frontend Unit & Component Tests** | [`frontend/src/test/`](file:///Users/max/.gemini/antigravity/scratch/simmer/frontend/src/test) | `cd frontend && npm test -- --run` | **213 passed, 0 failed** *(33 test files)* | Executed in Vitest (`jsdom` environment); includes `PostRecipeAttachment.test.tsx`, `RecipeBookmark.test.tsx`, `RecipeFormUX.test.tsx`, `UiBistroPop.test.tsx`, `UiProfileAndAdmin.test.tsx`, `UiRecipeDetail.test.tsx`, and `UiThemeAndHome.test.tsx` |
| **Total Automated Unit/Integration** | — | — | **537 passed, 0 failed** | **Zero failed tests on latest `main`** |
| **Playwright End-to-End Browser Specs** | [`frontend/e2e/`](file:///Users/max/.gemini/antigravity/scratch/simmer/frontend/e2e) | `cd frontend && E2E_PYTHON=../backend/.venv/bin/python npm run test:e2e` | **Blocked locally (`npx playwright install` required)** | 6 spec files / 7 tests (`cold-start.spec.ts`, `create-post.spec.ts`, `post-recipe-attachment.spec.ts`, `recommendations.spec.ts`, `sprint1.spec.ts`, `trending.spec.ts`); servers launched cleanly, but Chromium headless binary is not cached on this machine |
