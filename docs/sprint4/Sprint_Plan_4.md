# Sprint 4 Plan — CSE 115A / CMPS 115 Software Methodology

**GitHub Repo:** https://github.com/MMax1212/simmer-app  
**Document Name:** Sprint 4 Plan  
**Product Name:** Simmer  
**Team Name:** Team Simmer (Maximo Mora, Bryan Moreno, Ulises Diaz, John Weaver, Benjamin Ong)  
**Sprint Period:** November 23, 2026 – December 6, 2026 *(Release verification through December 11, 2026)*  
**Sprint Completion Date:** December 11, 2026  
**Revision:** 1.1  
**Revision Date:** December 1, 2026  
**Reference Document:** [Release_Plan_v1.1.md](../Release_Plan_v1.1.md)

---

## 1. Sprint Goal

> **Goal:** Complete and launch the Simmer MVP release (v1.0) by delivering an aggregated multi-recipe grocery checklist generator (leveraging SPK-3.1 algorithm research), user friend discovery search, trending recipe recommendations, and smart dietary/occasion filtering, while executing production staging deployment and end-to-end release verification.

---

## 2. Dependency Analysis Among Sprint 4 Items

Before task scheduling, the team conducted an intra-sprint dependency analysis to establish the optimal development sequence and prevent integration bottlenecks:

```mermaid
flowchart TD
    SPK3_1["SPK-3.1: Grocery Spike Findings\n(Normalized units & math algorithms)\n[Completed in Sprint 3]"]
    US3_3["US3.3: Likes & Comments\n(Interaction counts data model)\n[Completed in Sprint 3]"]
    US3_5["US3.5: User Follows\n(Follower social graph)\n[Completed in Sprint 3]"]
    US2_1["US2.1/US2.2: Recipe Search\n(Faceted query engine baseline)\n[Completed in Sprint 2]"]

    INF4_1["INF-4.1: Production Staging\n(Docker, Cloud DB, Secrets, CI/CD)\n[3 pts - {P1}]"]
    US4_1["US4.1: Friend Search & Network\n(User lookup & quick-follow)\n[5 pts - {P1}]"]
    US4_2["US4.2: Grocery Checklist Generator\n(Multi-recipe ingredient aggregation)\n[5 pts - {P1}]"]
    US4_3["US4.3: Discovery & Trending Feed\n(Trending score & recommendations)\n[5 pts - {P2}]"]
    US4_4["US4.4: Dietary & Occasion Filtering\n(Dietary tags, occasion presets)\n[5 pts - {P2}]"]

    SPK3_1 -->|Provides parsing & arithmetic logic| US4_2
    US3_5 -->|Provides follow status flags| US4_1
    US3_3 -->|Provides like weights for trending formula| US4_3
    US2_1 -->|Provides search engine baseline| US4_4
    INF4_1 -.->|Provides staging environment for final QA| US4_2
    INF4_1 -.->|Provides staging environment for final QA| US4_3
```

### Detailed Dependency Breakdown:
1. **INF-4.1 (Production Staging) is Foundational for Release:**
   - *Technical Reason:* Runs in parallel from Day 1 to establish Docker containerization, staging cloud databases, and secret injection. All sprint feature slices deploy continuously to this staging environment for final acceptance testing against Release Goal 5.
2. **US4.2 (Grocery Checklist Generator) depends on SPK-3.1 Spike Findings:**
   - *Technical Reason:* Building the grocery checklist engine directly applies the ingredient normalization and fractional unit addition algorithms prototyped during Sprint 3 in **SPK-3.1**. It aggregates ingredients across multiple recipes without creating duplicate entries (e.g., combining 1/2 cup diced onions and 1 cup chopped onions into 1.5 cups onions).
3. **US4.1 (Friend Search) depends on US3.5 (Follow Network):**
   - *Technical Reason:* User search queries return chef profiles with an `is_following` boolean state and interactive follow/unfollow buttons that directly invoke the follow relationship endpoints implemented in Sprint 3 (**US3.5**).
4. **US4.3 (Trending & Discovery Feed) depends on US3.3 (Likes & Comments Data):**
   - *Technical Reason:* The trending ranking formula scores recipes based on recent likes, comments, and cooking completions recorded in **US3.3** and **US2.3**, with time-decay weighting to prevent older dishes from permanently dominating the discovery feed.
5. **US4.4 (Dietary & Occasion Filtering) extends US2.1 & US2.2 Search Engine:**
   - *Technical Reason:* Extends the existing faceted search engine in `backend/app/api/recipes.py` to support multi-select dietary tags (vegan, vegetarian, gluten-free, keto) and occasion categorizations (quick dinner, date night, meal prep).

---

## 3. Task Listing (Organized by User Story in Priority Order)

*Note: In accordance with CMPS 115 guidelines, all individual task estimates are $\le 6$ ideal engineering hours. Stories are listed in strict priority order ({P1} to {P2}).*

### Infrastructure Item 1 (Priority {P1} — 3 Story Points | Associated Goal 5)
**INF-4.1:** *Production staging deployment (cloud database migration, environment secret management, and final build optimization).*

- **Task 4.0.1:** Build multi-stage production Dockerfile container configurations for Python FastAPI backend and Vite React frontend — *4 hours*
- **Task 4.0.2:** Configure staging cloud database instance, SSL connection strings, and secure environment secret injection — *4 hours*
- **Task 4.0.3:** Configure automated staging deployment GitHub Actions workflow and automated health check smoke tests — *3 hours*
- **Task 4.0.4:** Execute bundle minification, gzip asset compression audit, and client load-time performance profiling — *3 hours*  
**Total for Infrastructure Item 1 (INF-4.1): 14 hours**

---

### User Story 1 (Priority {P1} — 5 Story Points | Associated Goal 4)
**US4.1:** *As a user, I want to find and connect with friends via username search so that I can build my culinary network.*

- **Task 4.1.1:** Implement backend user search endpoint (`GET /api/v1/users/search?q=...`) supporting case-insensitive prefix matching with pagination — *4 hours*
- **Task 4.1.2:** Add `is_following` relationship status and follower count annotations to user search response DTOs — *3 hours*
- **Task 4.1.3:** Build debounced search input component with live dropdown results and keyboard navigation in React — *5 hours*
- **Task 4.1.4:** Build dedicated "Find Chefs & Friends" directory page with profile summary cards and instant follow action toggles — *4 hours*
- **Task 4.1.5:** Build "Suggested Cooks to Follow" carousel component based on mutual follows and popular creators — *4 hours*
- **Task 4.1.6:** Write automated Pytest and Vitest suites verifying search accuracy, self-search exclusion, and follow button state synchronization — *4 hours*  
**Total for User Story 1 (US4.1): 24 hours**

---

### User Story 2 (Priority {P1} — 5 Story Points | Associated Goal 2)
**US4.2:** *As a user, I want to generate an aggregated grocery checklist from selected recipes so that I know what to purchase at the store.*

- **Task 4.2.1:** Implement ingredient name stemming and unit aggregation service (`backend/app/services/grocery.py`) using SPK-3.1 algorithms — *5 hours*
- **Task 4.2.2:** Design and create `grocery_lists` and `grocery_items` database tables with foreign keys and Alembic migration — *4 hours*
- **Task 4.2.3:** Build backend grocery checklist REST API endpoints (`POST /api/v1/grocery-list/generate`, `GET /api/v1/grocery-list`, `PATCH /api/v1/grocery-items/{id}`) — *4 hours*
- **Task 4.2.4:** Build "Add to Grocery List" multi-recipe selector modal on recipe cards and recipe detail pages in React — *4 hours*
- **Task 4.2.5:** Build interactive Grocery Checklist page with grocery aisles/departments, item strike-throughs, and manual custom item entry — *4 hours*
- **Task 4.2.6:** Write automated test suites verifying unit conversion arithmetic (fractions, volume/weight additions), item toggle state, and list persistence — *4 hours*  
**Total for User Story 2 (US4.2): 25 hours**

---

### User Story 3 (Priority {P2} — 5 Story Points | Associated Goal 3)
**US4.3:** *As a user, I want to browse a personalized discovery feed of trending recipes so that I can explore new culinary ideas.*

- **Task 4.3.1:** Design and implement trending score ranking query in SQLAlchemy combining like count, comment activity, and time decay — *4 hours*
- **Task 4.3.2:** Implement backend discovery feed API endpoints (`GET /api/v1/recipes/trending` and `GET /api/v1/recipes/recommended`) — *4 hours*
- **Task 4.3.3:** Build "Trending Recipes This Week" horizontal card carousel component on the Home feed — *4 hours*
- **Task 4.3.4:** Build personalized recommendation section matching recipes against user's profile culinary preferences — *4 hours*
- **Task 4.3.5:** Implement elegant cold-start fallback state for newly registered users with empty preferences or low platform activity — *3 hours*
- **Task 4.3.6:** Write automated integration tests for ranking formula accuracy, score decay calculations, and preference matching — *5 hours*  
**Total for User Story 3 (US4.3): 24 hours**

---

### User Story 4 (Priority {P2} — 5 Story Points | Associated Goal 3)
**US4.4:** *As a user, I want to filter recipes by dietary tags (low-calorie, vegan) and occasions (quick dinner, date night) so that I find meals tailored to my needs.*

- **Task 4.4.1:** Design database schema extension and seed data for curated dietary categories (vegan, vegetarian, gluten-free, keto, low-carb) and occasion tags — *4 hours*
- **Task 4.4.2:** Update backend search engine in `recipes.py` to support multi-select dietary and occasion query filters with boolean AND/OR logic — *4 hours*
- **Task 4.4.3:** Build dietary and occasion filter drawer modal with multi-select badge chips on `RecipesPage.tsx` — *4 hours*
- **Task 4.4.4:** Implement dietary badge pills and occasion icons on `RecipeCard` and `RecipeDetail` components — *4 hours*
- **Task 4.4.5:** Build quick-filter preset cards on the Home explore page (e.g., "Under 30 Mins", "Plant-Based", "Date Night Dinner") — *3 hours*
- **Task 4.4.6:** Write automated test suite verifying multi-facet query combinations, strict exclusions, and responsive UI filter states — *4 hours*  
**Total for User Story 4 (US4.4): 23 hours**

---

## 4. Workload Summary

- **Total Planned Workload:** 110 Ideal Engineering Hours
- **Total Story Points:** 23 Points (20 feature points + 3 infrastructure points)
- **Team Size:** 5 Members (Maximo Mora, Bryan Moreno, Ulises Diaz, John Weaver, Benjamin Ong)
- **Average Workload:** $110 \div 5 = 22.0\text{ ideal hours per member}$ across the 2-week sprint (~11.0 hours/week per developer).
- **Capacity Alignment:** Fully consistent with the team's demonstrated velocity of ~21–23 story points and the commitments outlined in `Release_Plan_v1.1.md`.

---

## 5. Team Roles for Sprint 4

| Team Member | Role(s) | Primary Sprint Responsibilities |
| :--- | :--- | :--- |
| **Maximo Mora** | Product Owner (PO), Full-Stack Developer | Feature Lead for **US4.4 (Dietary & Occasion Filtering: curated dietary/occasion tag seeds `0010`, multi-facet search queries, `DietaryFilterDrawer`, `RecipeBadges`, `QuickFilterPresets` & combination tests)**, post-sprint **Recipe Comments (`0012`) & Public Chef Profiles (`UserProfilePage`)**, and MVP release sign-off. |
| **John Weaver** | Scrum Master, Full-Stack Developer | Sprint 4 facilitation, daily standups, blocker escalation, **INF-4.1 (Production Staging: Dockerfiles, `nginx.conf`, `docker-compose.staging.yml`, PostgreSQL pooling/SSL config & `/api/health/db`)**, and **DB-backed Media Uploads (`ImageUploadField`)**. |
| **Bryan Moreno** | Full-Stack Developer | Feature Lead for **US4.1 (Friend Search & Network: `/users/search` & `/suggested` endpoints, `UserSearchInput`, `FindFriends` directory, `SuggestedCooksCarousel`, and search/network sync tests)**. |
| **Benjamin Ong** | Full-Stack Developer | Feature Lead for **US4.2 (Grocery Checklist Generator: ingredient stemming & unit math `grocery.py`, `grocery_lists`/`grocery_items` migration `0011`, grocery APIs, `AddToGroceryModal`, `GroceryPage`, tests)**, custom hashtag/filter polish, and SQLite concurrency tuning. |
| **Ulises Diaz** | Full-Stack Developer | Feature Lead for **US4.3 (Trending & Discovery Feed: time-decay ranking `trending.py`, personalized `recommendations.py`, `/recipes/trending` & `/recommended` APIs, `TrendingCarousel`, `RecommendedRecipes`, cold-start E2E specs)**, and **Profile Post Creation (`PostCreate`)**. |

---

## 6. Initial Task Assignment (Day 1)

Every team member has been assigned their starting item and initial task for Day 1:

| Team Member | Initial Story / Item | Initial Task Assignment | Estimated Hours |
| :--- | :--- | :--- | :---: |
| **Maximo Mora** | **US4.4** (Dietary & Occasion) | **Task 4.4.1:** Design database schema extension and seed data for dietary & occasion tags | 4 hrs |
| **John Weaver** | **INF-4.1** (Production Staging) | **Task 4.0.2:** Configure staging cloud database instance and secure environment secret injection | 4 hrs |
| **Bryan Moreno** | **US4.1** (Friend Search) | **Task 4.1.1:** Implement backend user search endpoint (`GET /api/v1/users/search`) | 4 hrs |
| **Benjamin Ong** | **US4.2** (Grocery Checklist) | **Task 4.2.1:** Implement ingredient name stemming and unit aggregation service in Python | 5 hrs |
| **Ulises Diaz** | **US4.3** (Trending & Discovery) | **Task 4.3.1:** Design and implement trending score ranking query in SQLAlchemy | 4 hrs |

---

## 7. Initial Burnup Chart

- **Document Label:** `Simmer — Sprint 4 Initial Burnup Chart`
- **Sprint Baseline Scope:** 110 ideal hours / 23 story points (20 feature points + 3 infrastructure points).
- **Tracking Frequency & Location:** Maintained live on the team GitHub Projects board and physically mirrored on the CSE 115 Lab whiteboard.

```
Hours
 110 |------------------------------------------------ Total Scope Line (110h)
  95 |                                             /
  80 |                                      /
  65 |                               /
  50 |                        /
  35 |                 /
  20 |          /
   0 +------+------+------+------+------+------+------+
    Day 1  Day 3  Day 5  Day 7  Day 9  Day 11 Day 14
```

| Sprint Milestone | Day 1 | Day 3 | Day 5 | Day 7 | Day 9 | Day 11 | Day 14 (Release) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Total Scope (Commitment)** | 110 hrs | 110 hrs | 110 hrs | 110 hrs | 110 hrs | 110 hrs | 110 hrs |
| **Target Burnup (Planned Hours Done)** | 0 hrs | 19 hrs | 38 hrs | 57 hrs | 76 hrs | 94 hrs | 110 hrs |
| **Target Story Points Completed** | 0 pts | 4 pts | 8 pts | 12 pts | 16 pts | 20 pts | 23 pts |

---

## 8. Initial Scrum Board (Sprint Task Board)

| User Story / Item | Tasks Not Started | Tasks in Progress | Tasks Completed |
| :--- | :--- | :--- | :---: |
| **INF-4.1: Production Staging** *(3 pts)* | • Task 4.0.1: Multi-stage Dockerfile setup (4h)<br>• Task 4.0.3: Staging CI/CD workflow & smoke tests (3h)<br>• Task 4.0.4: Asset minification & load-time audit (3h) | • **Task 4.0.2:** Staging cloud DB & secrets [John, 4h] | *None (Day 1)* |
| **US4.1: Friend Search & Network** *(5 pts)* | • Task 4.1.2: Add follow status annotations (3h)<br>• Task 4.1.3: Debounced search dropdown UI (5h)<br>• Task 4.1.4: Find Friends directory page (4h)<br>• Task 4.1.5: Suggested Cooks carousel (4h)<br>• Task 4.1.6: Friend search automated test suite (4h) | • **Task 4.1.1:** User search backend endpoint [Bryan, 4h] | *None (Day 1)* |
| **US4.2: Grocery Checklist** *(5 pts)* | • Task 4.2.2: Grocery tables DB migration (4h)<br>• Task 4.2.3: Grocery checklist REST API (4h)<br>• Task 4.2.4: Add to grocery list recipe modal (4h)<br>• Task 4.2.5: Interactive grocery checklist page (4h)<br>• Task 4.2.6: Unit conversion test suite (4h) | • **Task 4.2.1:** Ingredient stemming & unit math service [Benjamin, 5h] | *None (Day 1)* |
| **US4.3: Trending & Discovery Feed** *(5 pts)* | • Task 4.3.2: Trending discovery API endpoints (4h)<br>• Task 4.3.3: Trending recipes hero carousel (4h)<br>• Task 4.3.4: Profile preference recommendations (4h)<br>• Task 4.3.5: Cold-start fallback state (3h)<br>• Task 4.3.6: Trending ranking test suite (5h) | • **Task 4.3.1:** Trending score ranking query [Ulises, 4h] | *None (Day 1)* |
| **US4.4: Dietary & Occasion Filtering** *(5 pts)* | • Task 4.4.2: Multi-select dietary search queries (4h)<br>• Task 4.4.3: Dietary & occasion filter drawer UI (4h)<br>• Task 4.4.4: Dietary badge pills on cards (4h)<br>• Task 4.4.5: Home explore preset cards (3h)<br>• Task 4.4.6: Dietary combinations test suite (4h) | • **Task 4.4.1:** Dietary & occasion tags schema [Maximo, 4h] | *None (Day 1)* |

---

## 9. Scrum Meeting Schedule

The team meets three times per week during the 2-week sprint cycle:

- **Monday:** 10:30 AM – 11:30 AM (In-person, Engineering Lab) — *Sprint Planning / Weekly kickoff*
- **Wednesday:** 10:30 AM – 11:30 AM (In-person, Engineering Lab) — **Official TA / Tutor Lab Check-in Meeting**
- **Friday:** 10:30 AM – 11:30 AM (In-person, Engineering Lab / Hybrid) — *Weekly progress review & code sync*

Standup updates and daily progress notes are logged in the team Discord `#daily-standup` channel. Immediate blockers are escalated directly to Scrum Master **John Weaver**, and any schedule revisions are reported to the TA at least 24 hours in advance.
