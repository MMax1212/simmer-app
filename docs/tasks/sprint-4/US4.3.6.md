---
id: US4.3.6
story: US4.3
sprint: 4
assignee: Ulises Diaz
estimate_hours: 5
---

# Verify discovery ranking and preference matching through real HTTP requests

## Description

Serves US4.3 by adding integration tests for persisted engagement, ranking accuracy, clock-based score decay and saved-profile recommendation changes. Implements issue #71 in PR #101. The 5-hour estimate comes from Sprint 4 Plan Task 4.3.6. Production ranking/matching already existed; this increment adds backend acceptance coverage without changing production source, frontend code, schema, dependencies or shared fixtures.

## Specs

- backend/tests/test_US4_3_6.py exercises real likes/unlikes, comments, cooking logs and profile writes, followed by GET /api/v1/recipes/trending and GET /api/v1/recipes/recommended. Ranking/matching services are not mocked.
- Create multiple recipe-linked posts and engagement rows so multiplied joins or omitted events change independently calculated expected scores: (likes*2 + comments*3 + cooking_logs*5)/(recipe_age_hours+2)^1.5.
- Verify unliking changes persisted counts and both discovery responses. Use two cooks when creating two cooking logs so setup respects the real cooldown.
- Inject only the discovery clock, with known recipe ages; advancing it 24 hours decreases exact scores and reverses ranking, and limit=1 returns the new leader.
- Update saved preferences through the profile API, then read recommendations. The first account's matches change, a second account retains its own preferences, and query parameters cannot override the saved profile.
- Use the existing isolated in-memory database fixture. Reuse existing real-browser matching/logout, cold-start onboarding and mobile-carousel journeys instead of adding duplicate browser tests.

## Requirements

- Cross actual FastAPI HTTP routes, SQLAlchemy persistence, ranking/matching SQL and response serialization. Expected scores are literal calculations from the specification, not imported production constants.
- Keep fixtures isolated from user data; use a stable captured clock and valid authenticated accounts. Respect production cooking-log constraints.
- Add assertions for existing behavior without manufacturing a production defect or weakening a test to force a red/green history.
- Explain regression risks and unusual setup in comments. New Python uses 100-character lines with no indentation tabs or trailing whitespace. Existing backend suites must remain passing.

## Acceptance criteria

1. Real HTTP likes on multiple posts, comments and two valid cooking logs produce exact independently calculated scores and counts through both discovery routes (test_http_engagement_writes_feed_exact_gravity_scores, parameterized by endpoint).
2. Unliking through HTTP reduces the stored like count and expected discovery score (the same engagement integration case).
3. Advancing discovery time by 24 hours changes scores by the specified recipe-age formula, reverses order and makes limit=1 return the new leader (test_api_clock_advance_decays_scores_and_changes_first_page, parameterized by endpoint).
4. A real saved-profile edit changes the first account's matches while the second account retains its own matches (test_saved_profile_edits_change_matches_without_changing_other_accounts).
5. Query parameters cannot replace saved-profile preferences, and a genuine nonmatch remains empty (the same saved-profile integration case).

### Recorded verification and sensitivity checks

Original implementation PR #101 adds five parameterized integration cases. They passed without production changes after correcting test setup to use two cooks. Three isolated child-process mutations were each caught by assertion: wrong like weight (3 instead of 2), wrong exponent (1 instead of 1.5), and a route ignoring saved preferences. Mutations affected in-memory globals in child interpreters, not repository source.

Historical full backend regression passed 281 tests with two existing dependency/duplicate-follow warnings; formatting checks passed. These are recorded results, not fresh application tests for this documentation correction. SQLite execution was verified; PostgreSQL runtime staging verification remains separate.
