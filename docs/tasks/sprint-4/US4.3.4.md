---
id: US4.3.4
story: US4.3
sprint: 4
assignee: Ulises Diaz
estimate_hours: 4
---

# Show recommendations based on the signed-in user's preferences

## Description

Serves US4.3 by adding Recommended for You between trending and the Home timeline. Implements issue #66 in PR #99 using the existing authenticated discovery endpoint. Backend matching, new dependencies and dedicated cold-start guidance are outside this UI increment. The 4-hour estimate comes from Sprint 4 Plan Task 4.3.4.

## Specs

- Signed-in Home users request up to five cards from GET /api/v1/recipes/recommended through frontend/src/services/api.ts with the current bearer session. Preserve the server's relevance/fallback ordering and link cards to recipe detail.
- Reuse DiscoveryRecipeCard so trending and recommended cards expose consistent public recipe fields and image behavior.
- Show independent loading, successful empty, error and Retry states without blocking trending or the timeline.
- While authentication is absent or unresolved, hide the section and do not make private requests.
- Key state to the authenticated account and saved culinary preferences. Account changes or preference edits remove obsolete cards synchronously; ignore late requests after account changes, unmount or retry.
- Retain server empty-preference fallback without describing fallback cards as preference matches. US4.3.5 supplies dedicated badges and guidance.
- Interfaces: frontend/src/pages/Home.tsx, frontend/src/components/RecommendedRecipes.tsx, frontend/src/components/DiscoveryRecipeCard.tsx, api.getRecommendedRecipes in frontend/src/services/api.ts, frontend/src/test/RecommendedRecipes.test.tsx and the real-API browser recommendation/logout journey.

## Requirements

- Use the existing authentication provider and central API client. Never reuse another account's cards or credentials.
- Keep public trending and existing feed behavior independent from recommendation failures and logout.
- Preserve draft/saved profile semantics and server matching order; the UI must not invent alternate ranking or matching rules.
- Add no backend endpoint, schema migration or dependency. Tests use deferred promises for late-response races and explain the risks each scenario checks.

## Acceptance criteria

1. A signed-in user requests limit=5 and sees the returned recommendation cards between trending and the timeline, in server order and with working detail links (render/order/Home-placement component coverage).
2. The real API client sends the current bearer credentials to the recommended endpoint (authenticated API-client case).
3. Visitors and unresolved sessions see no private section and initiate no recommendation request (authentication visibility cases).
4. Loading, empty results, server failure and a successful Retry are displayed independently from public trending and feed state (state/retry component cases).
5. Preference edits, account changes and logout immediately clear obsolete cards; delayed earlier responses cannot restore them (deferred-response and session-isolation cases).
6. A real account with stored culinary preferences sees a matching recipe, excludes an unrelated recipe, and loses the private section on logout while public trending remains (real-API browser recommendation/logout journey).

### Recorded verification

Original implementation PR #99 contains the recommendation UI, shared-card extraction and tests. Against an empty scaffold, five behavior cases failed and two passed; all seven then passed after implementation. Historical checks: 105 frontend tests, production build and four browser integration cases passed. These are recorded results, not new application test runs for this documentation-only correction.
