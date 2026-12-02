# Final Project Submission

**Document Name:** Final Project Submission  
**Course:** CSE 115A – Introduction to Software Engineering  
**Product Name:** Simmer — Cooking Social Media Web Application  
**Team Name:** Team Simmer (Maximo Mora, Bryan Moreno, Ulises Diaz, John Weaver, Benjamin Ong)  
**Submission Target:** Sprint 4 Completion (Release v1.0)  
**Date:** December 1, 2026  

---

## Release Branch Checklist Overview

This document maps each required element of the **CSE 115A Final Project Submission** to its exact location in the Simmer release repository (`https://github.com/MMax1212/simmer-app`).

| Submission Element | Status | Primary Repository Location(s) |
| :--- | :---: | :--- |
| **1. Source Code** | Ready | `backend/`, `frontend/`, `docker-compose.staging.yml`, `.github/workflows/ci.yml` |
| **2. Test Code** | Ready | `backend/tests/`, `frontend/src/test/`, `frontend/e2e/` |
| **3. Scrum Documents** | Ready | `docs/release_plans/`, `docs/sprint1/`–`docs/sprint4/`, `docs/definition_of_done/`, `docs/code_standards/` |
| **4. Test Plan and Report** | Ready | [Test_Plan_and_Report.md](../test_plan_and_report/Test_Plan_and_Report.md) |
| **5. Release Summary Document** | Ready | [Release_Summary.md](../release_summary/Release_Summary.md) |
| **6. Release Documents** | Ready | [README.md](../../README.md), [API_README.md](../api/API_README.md), [Architecture_Design.md](../Architecture_Design/Architecture_Design.md) |

> **Release Branch Note:** As of December 1, 2026, all Sprint 1–4 code and documentation are integrated on `main` (`7e532a7` / follow-on docs commits). Create the final submission branch (e.g., `git checkout -b release-v1.0 && git push -u origin release-v1.0`) from `main` once all final documentation PRs are merged.

---

## 1. Source Code

Contains all backend, frontend, database migration, and local/staging configuration files needed to install, migrate, build, and run Simmer for demonstration and code review.

- **Backend API (`backend/`):**
  - `backend/app/main.py` — FastAPI application entrypoint, CORS middleware, validation handler, health probes (`/api/health`, `/api/health/db`)
  - `backend/app/api/` — Route handlers (`deps.py`, `auth.py`, `users.py`, `recipes.py`, `discovery.py`, `posts.py`, `feed.py`, `grocery.py`, `media.py`, `admin.py`)
  - `backend/app/core/` — Configuration (`config.py`), Argon2/PyJWT security (`security.py`), SQLAlchemy engine & pooling (`database.py`)
  - `backend/app/models/` — SQLAlchemy 2.0 ORM entities (`user.py`, `recipe.py`, `recipe_comment.py`, `completed_recipe.py`, `post.py`, `post_like.py`, `post_comment.py`, `saved_post.py`, `saved_recipe.py`, `user_follow.py`, `grocery.py`, `media.py`, `audit.py`)
  - `backend/app/schemas/` — Pydantic v2 DTO schemas
  - `backend/app/services/` — Domain services (`trending.py`, `recommendations.py`, `grocery.py`)
  - `backend/migrations/` & `backend/alembic.ini` — Alembic schema migrations (`0001_legacy_baseline.py` through `0014_saved_recipes.py`)
  - `backend/.env.example` — Environment variable template
- **Frontend SPA (`frontend/`):**
  - `frontend/src/App.tsx`, `frontend/src/main.tsx`, `frontend/index.html` — React Router setup and application root
  - `frontend/src/pages/` — Top-level pages (`Home.tsx`, `RecipesPage.tsx`, `RecipeDetail.tsx`, `RecipeForm.tsx`, `MyRecipes.tsx`, `PostCreate.tsx`, `FindFriends.tsx`, `UserProfilePage.tsx`, `GroceryPage.tsx`, `Profile.tsx`, `Login.tsx`, `Register.tsx`, `Admin.tsx`)
  - `frontend/src/components/` — Reusable UI widgets (`Navbar.tsx`, `FeedCard.tsx`, `RecipeCard.tsx`, `DiscoveryRecipeCard.tsx`, `RecipeAttachmentPicker.tsx`, `ImageUploadField.tsx`, `CommentDrawer.tsx`, `LikeButton.tsx`, `BookmarkButton.tsx`, `FollowButton.tsx`, `AddToGroceryModal.tsx`, `DietaryFilterDrawer.tsx`, `QuickFilterPresets.tsx`, `TrendingCarousel.tsx`, `RecommendedRecipes.tsx`, `SuggestedCooksCarousel.tsx`, etc.)
  - `frontend/src/context/` — `auth.ts` & `AuthProvider.tsx`
  - `frontend/src/services/api.ts` — Centralized typed API client and DTOs
  - `frontend/vite.config.ts` & `frontend/.env.example`
- **Container & CI Definitions:**
  - `docker-compose.staging.yml` — Staging compose configuration
  - `.github/workflows/ci.yml` — GitHub Actions CI pipeline (Backend, Frontend build/tests, Chromium E2E)

---

## 2. Test Code

Automated test suites covering backend unit/API logic, frontend components/pages, and end-to-end browser workflows:

- **Backend Tests (`backend/tests/`):** 40 pytest test files + `conftest.py` (`cd backend && .venv/bin/pytest -q` — **324 passed, 0 failed**).
- **Frontend Unit & Component Tests (`frontend/src/test/`):** 33 Vitest + React Testing Library test files + `fixtures.ts` & `setup.ts` (`cd frontend && npm test -- --run` — **213 passed, 0 failed**).
- **Browser End-to-End Tests (`frontend/e2e/` & `frontend/playwright.config.ts`):** 6 Playwright specs (`cold-start.spec.ts`, `create-post.spec.ts`, `post-recipe-attachment.spec.ts`, `recommendations.spec.ts`, `sprint1.spec.ts`, `trending.spec.ts`; run via `cd frontend && E2E_PYTHON=../backend/.venv/bin/python npm run test:e2e` after `npx playwright install`).

---

## 3. Scrum Documents

- **Release Plans:**
  - [Release_Plan_v1.0.md](../release_plans/Release_Plan_v1.0.md)
  - [Release_Plan_v1.1.md](../release_plans/Release_Plan_v1.1.md)
- **Sprint Plans (Sprints 1–4):**
  - [Sprint_Plan_1.md](../sprint1/Sprint_Plan_1.md) *(also includes `intent.md`, `spec.md`)*
  - [Sprint_Plan_2.md](../sprint2/Sprint_Plan_2.md) *(also includes `Sprint_2_Plan_Simmer.pdf`, `intent.md`, `spec.md`, `US2.3_TDD.md`, `US2.4_IMPLEMENTATION.md`)*
  - [Sprint_Plan_3.md](../sprint3/Sprint_Plan_3.md) *(also includes `intent.md`, `spec.md`)*
  - [Sprint_Plan_4.md](../sprint4/Sprint_Plan_4.md) *(also includes `intent_4.md`, `spec_4.md`)*
  - Granular user-story task specs under `docs/tasks/` (`sprint-2/`, `sprint-3/`, `sprint-4/`, `local/`)
- **Sprint Reports & Retrospectives (Sprints 1–4):**
  - [Sprint_1_Retrospective.md](../sprint1/Sprint_1_Retrospective.md) *(plus [SPRINT1_STATUS.md](../sprint1/SPRINT1_STATUS.md))*
  - [Sprint_2_Retrospective.md](../sprint2/Sprint_2_Retrospective.md)
  - [Sprint_3_Retrospective.md](../sprint3/Sprint_3_Retrospective.md)
  - [Sprint_4_Retrospective.md](../sprint4/Sprint_4_Retrospective.md)
- **Team Working Agreements, Definition of Done & Style Guides:**
  - [Definition_of_Done.md](../definition_of_done/Definition_of_Done.md) — Task-level and User-Story-level DoD checklists
  - [Code-Standards.md](../code_standards/Code-Standards.md) — Python (PEP 8 / Google) & TypeScript/React naming, formatting, and architecture standards
  - Standup cadence, Discord communication agreements, and Scrum Master escalation policies in `Sprint_Plan_1.md`–`Sprint_Plan_4.md`

---

## 4. Test Plan and Report

- [Test_Plan_and_Report.md](../test_plan_and_report/Test_Plan_and_Report.md) — Contains the covered Sprint 1–4 user stories, 12 end-to-end system walkthrough test scenarios with `[Pass / Fail]` sign-off placeholders, and verified unit/integration/E2E suite directories, run commands, and live results.

---

## 5. Release Summary Document

- [Release_Summary.md](../release_summary/Release_Summary.md) — Contains key user stories and verification acceptance criteria, documented known bugs/omissions/design shortcuts referencing the Test Plan and Report, and a prioritized follow-on Product Backlog (`P0`–`P3`).

---

## 6. Release Documents (Installation, Dependencies, Guides & Design)

- **Installation & Developer Guides (READMEs):**
  - [README.md](../../README.md) — Project overview, repository map, local quickstart commands, team roles, and REST API summary
  - [backend/README.md](../../backend/README.md) — Python virtual environment, dependency installation, Alembic migrations, and Uvicorn launch steps
  - [frontend/README.md](../../frontend/README.md) — Node.js setup, `npm ci`, Vite dev server (`:5173`), `/api` proxy notes, and test commands
  - [SPRINT1_SETUP.md](../sprint1/SPRINT1_SETUP.md) — Detailed migration, authentication, admin bootstrap, and testing setup guide
  - [API_README.md](../api/API_README.md) — Detailed REST API contract, endpoints, payloads, and response schemas
- **Lists of Dependencies:**
  - **Backend ([requirements.txt](../../backend/requirements.txt)):** `fastapi>=0.115`, `uvicorn[standard]>=0.30`, `sqlalchemy>=2.0`, `pydantic[email]>=2.7`, `pydantic-settings>=2.3`, `PyJWT>=2.8`, `bcrypt>=4.1`, `argon2-cffi>=23.1`, `alembic>=1.13`, `python-multipart>=0.0.9`, `pytest>=8.0`, `httpx>=0.27`
  - **Frontend ([package.json](../../frontend/package.json) & `package-lock.json`):** Runtime dependencies (`react`, `react-dom`, `react-router-dom`, `lucide-react`) and build/test tooling (`typescript`, `vite`, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`, `vitest`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `jsdom`, `@playwright/test`)
- **Design Documents:**
  - [Architecture_Design.md](../Architecture_Design/Architecture_Design.md) — Revised System Architecture Design (v2.0) covering three-tier architecture, frontend/backend structure, ER schema, auth sequence, API table, and tradeoffs
  - [Architecture_Design_v1.md](../Architecture_Design/Architecture_Design_v1.md) — Original v1.0 baseline architecture document (archived)
