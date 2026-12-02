---
id: US4.3.1
story: US4.3
sprint: 4
assignee: Ulises Diaz
estimate_hours: 4
---

# Rank recipes using configurable engagement weights and time decay

## Description

Serves US4.3 (recipe discovery) by providing a read-only SQLAlchemy ranking service. This task specification describes the original implementation and tests in PR #83, linked to issue #61. API endpoints, Home UI, preference matching and cold-start fallback are later tasks. PR #99 subsequently replaced this experimental scoring policy with the recipe-age gravity contract documented in US4.3.2; the historical criteria below do not describe the current production policy.

## Specs

- Original interface: app.services.trending.rank_trending_recipes in backend/app/services/trending.py, returning typed TrendingRecipe records with the ORM recipe, score and in-window likes/comments/completion counts. Tests are backend/tests/test_US4_3_1.py at PR #83.
- Callers supply a timezone-aware clock, explicit finite nonnegative signal weights, positive lookback and decay values, limit 1–100 and nonnegative offset. Equivalent UTC-offset clocks represent the same instant; unsupported SQL dialects raise NotImplementedError.
- Each in-window event contributes event_weight / (1 + age_hours / decay_hours); sum contributions per recipe. Decay uses event time, not recipe creation time. A zero-weight signal is counted but contributes zero score.
- Likes/comments contribute through recipe-linked posts; cooking completions link directly to recipes. UNION ALL preserves one event per row and prevents multiplied engagement counts.
- Include exact lookback cutoff and current time; exclude stale/future events and unlinked posts. Return positive-score recipes ordered by score descending, then recipe ID ascending, with SQL pagination.
- Return one row per recipe and eagerly load author/tags in one SELECT. The service neither commits nor changes records; caller-owned SQLAlchemy autoflush still applies.
- SQLite execution is tested. PostgreSQL timestamp expressions are implemented but require runtime staging verification.

## Requirements

- Reuse existing recipe, post-engagement and completion models without a migration, new route, UI or dependency.
- Keep scoring policy explicit rather than selecting unapproved production weights. Original test examples use weights 3/5/4, seven days and 24-hour half-weight age solely as fixtures.
- Preserve deterministic ordering and correct counts with multiple posts, events and tags. Validate the clock, weights and pagination.
- Follow docs/Code-Standards.md for typed Python, four-space indentation, double quotes, explanatory comments and 100-character lines. Preserve existing regression behavior.

## Acceptance criteria

1. An empty database or recipes without positive in-window engagement returns an empty ranking.
2. Each like, comment and cooking completion contributes exactly once using the supplied weight and event-age decay; zero-weight events retain their counts without adding score.
3. Multiple posts and tags do not multiply counts or duplicate a recipe; unlinked, stale and future events are excluded while exact time boundaries are included.
4. Advancing the supplied clock decreases event contributions according to the stated formula; equivalent UTC-offset clocks yield the same results.
5. Equal-score recipes use ascending recipe ID and paginated results remain stable for a fixed clock and unchanged data.
6. Invalid weights, clock, decay/window values and pagination are rejected.
7. Ranking and loaded author/tag access require one SELECT and do not commit or mutate stored data.

### Recorded evidence and later policy change

The original PR #83 suite in backend/tests/test_US4_3_1.py covers the criteria above. The initial stub produced 16 failures and one passing empty-database case; the final suite had 19 passing cases after UTC-offset and single-query regressions. Historical full checks: 200 backend tests, 79 frontend tests, production build and fresh SQLite migration passed. PostgreSQL runtime support was not established. These are historical results, not a fresh test run.

For current behavior after PR #99, see US4.3.2: score = (likes*2 + comments*3 + cooking_logs*5)/(recipe_age_hours+2)^1.5, with endpoint pagination capped at 20 and global cold-start selection before pagination. This documentation correction changes no scoring code, tags or history.
