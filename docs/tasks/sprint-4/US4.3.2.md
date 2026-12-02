---
id: US4.3.2
story: US4.3
sprint: 4
assignee: Ulises Diaz
estimate_hours: 4
---

# Serve public trending recipes and authenticated recommendations

## Description

Serves US4.3 by exposing ranked recipe discovery through the public trending and authenticated recommended endpoints. Implements issue #62 in PR #99. This increment also aligns the original experimental US4.3.1 ranking policy with the subsequently approved gravity formula. Home cards and cold-start guidance are separate tasks; no schema migration is needed.

## Specs

- GET /api/v1/recipes/trending is public; GET /api/v1/recipes/recommended requires a valid active authenticated account. Both return List[TrendingRecipeOut], limit 10 by default, maximum 20, and optional nonnegative offset. Invalid pagination returns 422; missing, invalid or inactive recommendation sessions return 401.
- backend/app/services/trending.py ranks using (likes*2 + comments*3 + completed*5)/(recipe_age_hours+2)^1.5. Count all non-future engagement, exclude future recipes and unlinked post engagement, and avoid multiplied counts or duplicate cards.
- backend/app/services/recommendations.py matches the authenticated user's saved, normalized cuisine/meal/tag preferences. Match relevance determines order. Request parameters cannot substitute another user's profile.
- Empty/unusable preferences fall back to average cooking rating descending, then newest recipe and ascending ID. With no ratings use newest recipes. Genuine preference nonmatches remain empty.
- Trending selects fallback only on global cold start, before pagination; an empty later page must not trigger fallback.
- Public card serialization excludes credentials and private profile fields. Discovery routes precede the numeric recipe-ID route so existing recipe reads continue working.
- Interfaces: get_trending_recipes, get_recommended_recipes and get_discovery_clock in backend/app/api/discovery.py; TrendingRecipeOut in backend/app/schemas/discovery.py; the ranking and recommendation services; backend/tests/test_US4_3_1.py and backend/tests/test_US4_3_2.py. Contract references are Sprint 4 spec sections 3.1/4.3 and intent fallback scenarios.

## Requirements

- Reuse existing authentication, recipe/engagement tables and public recipe DTO fields. Add no migration, frontend UI or runtime dependency.
- Use named specification constants rather than the obsolete experimental environment policy. Compute aggregate ranking and pagination without multiplying engagement across posts/tags.
- Isolate saved preferences and session state per account; do not disclose private user information through public discovery.
- Use deterministic UTC clocks in tests. Preserve ordinary recipe routes and existing regression suites. PostgreSQL SQL compilation does not establish PostgreSQL runtime readiness.

## Acceptance criteria

1. Anonymous trending reads return ordered public summaries with independently calculated gravity scores and safe user fields (test_trending_is_public_ranked_and_returns_safe_summary and ranking tests).
2. Invalid limit/offset values return 422; default and maximum page sizes are honored, including later pages (pagination cases in test_US4_3_2.py).
3. Missing, invalid and inactive sessions cannot read recommendations (test_recommendations_require_authentication and test_invalid_or_inactive_sessions_cannot_read_recommendations).
4. Saved normalized cuisine, meal and tag preferences produce relevant, distinct cards for the current user without leaking another profile (preference and normalized-tag cases).
5. Empty/unusable preferences return average-rating/newest fallback; genuine nonmatches return an empty list, and future ratings do not alter valid fallback ordering (fallback cases).
6. Cold-start trending selects its fallback before pagination; an empty catalog returns a successful empty list and an empty later active page stays empty (cold-start and pagination cases).
7. Existing numeric recipe detail routes continue to return their recipe (test_numeric_recipe_route_still_works).

### Recorded verification

Original implementation PR #99 includes the API and ranking alignment. Behavior tests preceded source changes: 26 failed and seven passed against the old policy. Historical focused checks passed 35 ranking/API tests; full backend passed 270 tests with two existing warnings; 79 frontend tests, production build and two browser cases passed. PostgreSQL query compilation passed; runtime staging verification remained outstanding. These are recorded historical results, not a new application test run for this correction.
