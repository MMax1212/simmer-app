# Sprint 3 Plan — CSE 115A / CMPS 115 Software Methodology

**GitHub Repo:** https://github.com/MMax1212/simmer-app  
**Document Name:** Sprint 3 Plan  
**Product Name:** Simmer  
**Team Name:** Team Simmer (Maximo Mora, Bryan Moreno, Ulises Diaz, John Weaver, Benjamin Ong)  
**Sprint Period:** November 9, 2026 – November 22, 2026  
**Sprint Completion Date:** November 22, 2026  
**Revision:** 1.1  
**Revision Date:** December 1, 2026  
**Reference Document:** [Release_Plan_v1.1.md](../Release_Plan_v1.1.md)

---

## 1. Sprint Goal

> **Goal:** Transform Simmer into an active culinary community by delivering an end-to-end social feed platform where users can publish dish posts with food photos and linked recipes, engage through likes and threaded comments, bookmark favorite posts, and follow fellow home cooks, while conducting an exploratory spike on grocery checklist aggregation algorithms for Sprint 4.

---

## 2. Dependency Analysis Among Sprint 3 Items

Before task scheduling, the team conducted an intra-sprint dependency analysis to establish the optimal development sequence and prevent integration bottlenecks:

```mermaid
flowchart TD
    US3_1["US3.1: Publish Food Posts\n(Photos, Recipe Links, Captions)\n[5 pts - {P1}]"]
    US3_2["US3.2: Edit & Delete Posts\n(Author lifecycle management)\n[3 pts - {P1}]"]
    US3_3["US3.3: Likes & Comments\n(Social engagement & interactions)\n[5 pts - {P1}]"]
    US3_4["US3.4: Bookmark / Save Posts\n(Personal collections tab)\n[3 pts - {P2}]"]
    US3_5["US3.5: Follow Users & Feed\n(Following network & timeline)\n[3 pts - {P2}]"]
    SPK3_1["SPK-3.1: Grocery Algorithm Spike\n(Ingredient normalization & math for S4)\n[2 pts - {P2}]"]

    US3_1 -->|Provides posts table & base entities| US3_2
    US3_1 -->|Provides target post entities for interactions| US3_3
    US3_1 -->|Provides post cards to bookmark| US3_4
    US3_1 -->|Provides post stream for following timeline| US3_5
```

### Detailed Dependency Breakdown:
1. **US3.1 (Publish Posts) is Foundational:**
   - *Technical Reason:* All social features (editing, deleting, liking, commenting, bookmarking, and following feed delivery) operate on post entities. The database schema (`posts`), Pydantic DTOs, and creation endpoints created in **US3.1** establish the target foreign keys (`posts.id`) for all subsequent stories. John Weaver deploys the baseline schema and post endpoints on Day 1.
2. **US3.2 (Edit/Delete Posts) depends on US3.1 (Publish Posts):**
   - *Technical Reason:* Lifecycle updates and cascade deletions cannot be tested or verified until authoring and persistence models exist.
3. **US3.3 (Likes & Comments) depends on US3.1 (Publish Posts):**
   - *Technical Reason:* `post_likes` and `post_comments` require foreign keys referencing `posts.id`. The frontend comment drawer and animated heart button are integrated directly into the post card component built in US3.1.
4. **US3.4 (Bookmark Posts) depends on US3.1 (Publish Posts):**
   - *Technical Reason:* Bookmarking saves reference links to existing posts in a `saved_posts` collection; without post records, the collection has no data to display.
5. **US3.5 (Follow Users & Following Feed) depends on US3.1 (Publish Posts) & Sprint 2 Spike SPK-2.1:**
   - *Technical Reason:* The following feed filters posts by the author's follower network. It directly builds upon Bryan Moreno's feed architecture findings from **SPK-2.1** to deliver posts from followed authors.
6. **SPK-3.1 (Grocery Checklist Spike) is Independent:**
   - *Technical Reason:* An algorithmic and research spike conducted by Benjamin Ong in an isolated sandbox to evaluate ingredient name parsing and fractional unit math for Sprint 4 (**US4.2**). It operates independently of Sprint 3 feature delivery.

---

## 3. Task Listing (Organized by User Story in Priority Order)

*Note: In accordance with CMPS 115 guidelines, all individual task estimates are $\le 6$ ideal engineering hours. Stories are listed in strict priority order ({P1} to {P2}).*

### User Story 1 (Priority {P1} — 5 Story Points | Associated Goal 4)
**US3.1:** *As a user, I want to publish posts with food photos, recipe links, and descriptions so that I can share my culinary creations.*

- **Task 3.1.1:** Design and execute database schema migration for `posts` table (author FK, image URL, caption, optional `recipe_id` FK, timestamps) — *4 hours*
- **Task 3.1.2:** Build backend REST API endpoints for post creation (`POST /api/v1/posts`) and post retrieval (`GET /api/v1/posts/{id}`) — *4 hours*
- **Task 3.1.3:** Build modal/form UI for authoring a post with photo URL preview and recipe picker dropdown — *5 hours*
- **Task 3.1.4:** Implement public community feed post card component displaying author avatar, caption, food photo, and interactive recipe preview chip — *4 hours*
- **Task 3.1.5:** Write automated Pytest and Vitest suites for post creation, schema constraints, and recipe association — *5 hours*  
**Total for User Story 1 (US3.1): 22 hours**

---

### User Story 2 (Priority {P1} — 3 Story Points | Associated Goal 4)
**US3.2:** *As a user, I want to edit or delete my existing posts so that I can correct mistakes or remove unwanted content.*

- **Task 3.2.1:** Implement backend update and deletion endpoints (`PUT /api/v1/posts/{id}`, `DELETE /api/v1/posts/{id}`) with author authorization checks — *3 hours*
- **Task 3.2.2:** Build post action dropdown menu (Edit, Delete, confirmation modal) in React with author-only visibility — *3 hours*
- **Task 3.2.3:** Build post editing modal allowing caption and image updates — *3 hours*
- **Task 3.2.4:** Write automated integration tests for post edit validation, author-only permissions (HTTP 403), and cascade deletion — *4 hours*  
**Total for User Story 2 (US3.2): 13 hours**

---

### User Story 3 (Priority {P1} — 5 Story Points | Associated Goal 4)
**US3.3:** *As a user, I want to like and comment on community posts so that I can engage with other food creators.*

- **Task 3.3.1:** Create database schema and Alembic migrations for `post_likes` and `post_comments` relational tables with foreign keys and cascade rules — *4 hours*
- **Task 3.3.2:** Build backend endpoints for toggling likes (`POST /api/v1/posts/{id}/like`) and listing likers — *3 hours*
- **Task 3.3.3:** Build backend endpoints for creating, listing, and deleting post comments (`GET/POST /api/v1/posts/{id}/comments`, `DELETE /api/v1/comments/{id}`) — *4 hours*
- **Task 3.3.4:** Implement interactive Heart like button with animated counter and instant optimistic UI update — *3 hours*
- **Task 3.3.5:** Build slide-out or expandable comment thread drawer with real-time comment authoring in React — *5 hours*
- **Task 3.3.6:** Write automated test suite for like toggle idempotency, comment pagination, and XSS sanitization in comments — *5 hours*  
**Total for User Story 3 (US3.3): 24 hours**

---

### User Story 4 (Priority {P2} — 3 Story Points | Associated Goal 4)
**US3.4:** *As a user, I want to bookmark public posts into a "Saved Posts" collection so that I can revisit inspiring ideas later.*

- **Task 3.4.1:** Design and create `saved_posts` database join table with composite unique index (`user_id`, `post_id`) — *3 hours*
- **Task 3.4.2:** Build backend endpoints to bookmark/unbookmark posts (`POST /api/v1/posts/{id}/bookmark`) and list saved posts (`GET /api/v1/users/me/saved-posts`) — *3 hours*
- **Task 3.4.3:** Implement interactive Bookmark icon button on post cards with toggled state — *3 hours*
- **Task 3.4.4:** Build "Saved Posts" tab on user profile page displaying bookmarked posts grid — *4 hours*
- **Task 3.4.5:** Write automated unit and integration tests for bookmark toggle, user isolation, and deleted post handling — *3 hours*  
**Total for User Story 4 (US3.4): 16 hours**

---

### User Story 5 (Priority {P2} — 3 Story Points | Associated Goal 4)
**US3.5:** *As a user, I want to follow other users so that their new recipes and posts appear on my home feed.*

- **Task 3.5.1:** Create `user_follows` database join table with follower/following foreign keys, self-follow check, and indexes — *3 hours*
- **Task 3.5.2:** Implement backend follow/unfollow endpoints (`POST /api/v1/users/{id}/follow`) and follower/following count queries — *3 hours*
- **Task 3.5.3:** Implement timeline feed endpoint (`GET /api/v1/feed`) leveraging SPK-2.1 findings to deliver chronological posts from followed users — *4 hours*
- **Task 3.5.4:** Build Follow/Unfollow button component on user profiles and post author headers in React — *3 hours*
- **Task 3.5.5:** Build tabbed home feed UI toggling between "Global Community Feed" and "Following Feed" — *4 hours*
- **Task 3.5.6:** Write automated integration tests for follow relationship integrity, follow counts, and following feed filtering — *4 hours*  
**Total for User Story 5 (US3.5): 21 hours**

---

### Spike 1 (Priority {P2} — 2 Story Points | Associated Goal 3)
**SPK-3.1:** *Spike: Research grocery checklist aggregation logic (ingredient name normalization & fractional unit addition) for Sprint 4.*

- **Task 3.6.1:** Research and prototype ingredient name stemming/normalization algorithms (e.g., "chopped garlic" vs. "garlic cloves" $\rightarrow$ "garlic") — *4 hours*
- **Task 3.6.2:** Prototype fractional arithmetic and unit conversion library (combining cups, tablespoons, grams) and author recommendation doc for Sprint 4 — *4 hours*  
**Total for Spike 1 (SPK-3.1): 8 hours**

---

## 4. Workload Summary

- **Total Planned Workload:** 104 Ideal Engineering Hours
- **Total Story Points:** 21 Points (19 feature points + 2 spike points)
- **Team Size:** 5 Members
- **Average Workload:** $104 \div 5 = 20.8\text{ ideal hours per member}$ across the 2-week sprint (~10.4 hours/week per developer).
- **Capacity Alignment:** Matches the team's nominal velocity of ~21 points per sprint identified in the Release Plan.

---

## 5. Team Roles for Sprint 3

| Team Member | Role(s) | Primary Sprint Responsibilities |
| :--- | :--- | :--- |
| **Maximo Mora** | Product Owner (PO), Full-Stack Developer | Feature Lead for **US3.3 (Likes & Comments: `post_likes`/`post_comments` schema & migration `0007`, like toggle & comment CRUD endpoints, Heart `LikeButton`, slide-out `CommentDrawer` & tests)**, Code Standards / `API_README.md`, and acceptance verification. |
| **Ulises Diaz** | Scrum Master, Full-Stack Developer | Sprint 3 ceremonies, daily standup facilitation, blocker escalation, and Feature Lead for **US3.2 (Edit & Delete Posts: author-only `PUT`/`DELETE` endpoints, `PostActions` menu/delete confirmation, `PostEditModal`, and lifecycle tests)**. |
| **Bryan Moreno** | Full-Stack Developer | Feature Lead for **US3.5 (Follow Users & Following Feed: `user_follows` schema & migration `0009`, follow/unfollow endpoints, fan-out-on-read `/api/v1/feed`, `FollowButton`, tabbed Following/Global `Home` feed & tests)**. |
| **John Weaver** | Full-Stack Developer | Feature Lead for **US3.1 (Publish Food Posts: `posts` relational model & migration `0005`, post creation/retrieval endpoints, required media constraints, and post tests)**. |
| **Benjamin Ong** | Full-Stack Developer | Feature Lead for **US3.4 (Bookmark / Save Posts: `saved_posts` schema & migration `0008`, bookmark toggle & saved-posts endpoints, `BookmarkButton`, Profile Saved Posts tab & tests)**, **SPK-3.1 (Grocery Algorithm Spike)**, and PR integration/CI alignment. |

---

## 6. Initial Task Assignment (Day 1)

Every team member has been assigned their starting item and initial task for Day 1:

| Team Member | Initial Story / Item | Initial Task Assignment | Estimated Hours |
| :--- | :--- | :--- | :---: |
| **John Weaver** | **US3.1** (Publish Posts) | **Task 3.1.1:** Design and execute database schema migration (`0005`) for `posts` table | 4 hrs |
| **Ulises Diaz** | **US3.2** (Edit & Delete Posts) | **Task 3.2.1:** Implement backend author-only update & deletion endpoints (`PUT`/`DELETE`) | 3 hrs |
| **Maximo Mora** | **US3.3** (Likes & Comments) | **Task 3.3.4:** Implement interactive Heart `LikeButton` with optimistic UI counter | 3 hrs |
| **Benjamin Ong** | **US3.4** (Bookmark Posts) | **Task 3.4.1:** Design `saved_posts` database join table and bookmark test suite | 3 hrs |
| **Bryan Moreno** | **US3.5** (Follow Users & Feed) | **Task 3.5.1:** Create `user_follows` database join table and schema indexes | 3 hrs |

---

## 7. Initial Burnup Chart

- **Document Label:** `Simmer — Sprint 3 Initial Burnup Chart`
- **Sprint Baseline Scope:** 104 ideal hours / 21 story points (19 feature points + 2 spike points).
- **Tracking Frequency & Location:** Maintained live in the team GitHub Projects board and physically mirrored on the team whiteboard in the CSE 115 Lab.

```
Hours
 105 |------------------------------------------------ Total Scope Line (104h)
  90 |                                             /
  75 |                                      /
  60 |                               /
  45 |                        /
  30 |                 /
  15 |          /
   0 +------+------+------+------+------+------+------+
    Day 1  Day 3  Day 5  Day 7  Day 9  Day 11 Day 14
```

| Sprint Milestone | Day 1 | Day 3 | Day 5 | Day 7 | Day 9 | Day 11 | Day 14 (End) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Total Scope (Commitment)** | 104 hrs | 104 hrs | 104 hrs | 104 hrs | 104 hrs | 104 hrs | 104 hrs |
| **Target Burnup (Planned Hours Done)** | 0 hrs | 18 hrs | 36 hrs | 54 hrs | 72 hrs | 88 hrs | 104 hrs |
| **Target Story Points Completed** | 0 pts | 3 pts | 7 pts | 11 pts | 15 pts | 18 pts | 21 pts |

---

## 8. Initial Scrum Board (Sprint Task Board)

| User Story / Item | Tasks Not Started | Tasks in Progress | Tasks Completed |
| :--- | :--- | :--- | :---: |
| **US3.1: Publish Food Posts** *(5 pts)* | • Task 3.1.2: Post creation & detail API endpoints (4h)<br>• Task 3.1.3: Post creation modal UI (5h)<br>• Task 3.1.4: Feed post card UI component (4h)<br>• Task 3.1.5: Automated test suite for post authoring (5h) | • **Task 3.1.1:** Post schema DB migration [John, 4h] | *None (Day 1)* |
| **US3.2: Edit & Delete Posts** *(3 pts)* | • Task 3.2.2: Post action dropdown menu in React (3h)<br>• Task 3.2.3: Post editing modal (3h)<br>• Task 3.2.4: Post lifecycle automated tests (4h) | • **Task 3.2.1:** Post update & delete API endpoints [Ulises, 3h] | *None (Day 1)* |
| **US3.3: Likes & Comments** *(5 pts)* | • Task 3.3.1: Likes & comments DB schema (4h)<br>• Task 3.3.2: Toggle likes API endpoints (3h)<br>• Task 3.3.3: Post comments CRUD API (4h)<br>• Task 3.3.5: Comment thread drawer in React (5h)<br>• Task 3.3.6: Likes & comments automated test suite (5h) | • **Task 3.3.4:** Heart like button & optimistic UI [Maximo, 3h] | *None (Day 1)* |
| **US3.4: Bookmark / Save Posts** *(3 pts)* | • Task 3.4.2: Bookmark API endpoints (3h)<br>• Task 3.4.3: Bookmark icon button in React (3h)<br>• Task 3.4.4: Profile saved posts tab UI (4h)<br>• Task 3.4.5: Bookmark test suite (3h) | • **Task 3.4.1:** `saved_posts` DB table & indexes [Benjamin, 3h] | *None (Day 1)* |
| **US3.5: Follow Users & Following Feed** *(3 pts)* | • Task 3.5.2: Follow/unfollow API endpoints (3h)<br>• Task 3.5.3: Following timeline feed query endpoint (4h)<br>• Task 3.5.4: Follow/unfollow button on profiles (3h)<br>• Task 3.5.5: Feed tab switcher UI (4h)<br>• Task 3.5.6: Follow relationships test suite (4h) | • **Task 3.5.1:** `user_follows` DB table & indexes [Bryan, 3h] | *None (Day 1)* |
| **SPK-3.1: Grocery Algorithm Spike** *(2 pts)* | • Task 3.6.1: Research ingredient normalization algorithms (4h)<br>• Task 3.6.2: Prototype fractional arithmetic library & documentation (4h) | *(Scheduled for Week 2 [Benjamin])* | *None (Day 1)* |

---

## 9. Scrum Meeting Schedule

The team meets three times per week during the 2-week sprint cycle:

- **Monday:** 10:30 AM – 11:30 AM (In-person, Engineering Lab)
- **Wednesday:** 10:30 AM – 11:30 AM (In-person, Engineering Lab) — **Official TA / Tutor Lab Check-in Meeting**
- **Friday:** 10:30 AM – 11:30 AM (In-person, Engineering Lab / Hybrid)

Standup updates and daily progress notes are logged in the team Discord `#daily-standup` channel. Immediate blockers are escalated directly to Scrum Master **Ulises Diaz**, and any schedule revisions are reported to the TA at least 24 hours in advance.
