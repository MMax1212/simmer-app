---
id: US4.3.5
story: US4.3
sprint: 4
assignee: Ulises Diaz
estimate_hours: 3
---

# Explain discovery fallbacks and guide new users

## Description

Serves US4.3 by explaining cold-start discovery results and giving new users next steps when preferences or community engagement are absent. Implements issue #68 in PR #101 after PR #99 supplied discovery APIs and cards. The 3-hour estimate comes from Sprint 4 Plan Task 4.3.5. No backend scoring, DTO, schema or dependency changes belong to this UI increment.

## Specs

- Empty/unusable saved preferences label returned recommendations Community picks and show Choose your preferences linking to the profile editor. Do not call fallback cards preference matches.
- A successful empty catalog shows friendly onboarding with browse/share links. Genuine preference nonmatches have a different message and next steps. Anonymous recipe creation follows the existing protected-route login flow.
- Label a nonempty trending response Fresh picks only when all scores are zero; explain community cold start. A short page with positive scores remains normal trending.
- The inference relies on the API invariant: normal trending returns positive-score cards, global cold start returns zero-score recipes. Keep the list DTO and server ordering; use no additional probing request.
- Loading and failures never show successful-empty guidance. Retain independent error/Retry behavior and account/preference state resets.
- Reuse DiscoveryEmptyState for consistent next steps. Keep existing cards, keyboard scrolling and the timeline available without interruptive dialogs or motion.
- Interfaces are Home's discovery components, DiscoveryEmptyState, profile preference navigation, existing API responses, component/client tests under frontend/src/test and the real-API browser cold-start onboarding journey.

## Requirements

- Preserve existing discovery endpoints, serialized fields, ordering, authentication and session isolation. Add no backend/schema change or dependency.
- Distinguish empty catalog, genuine nonmatches, empty preferences, loading and request failure; do not infer fallback from page length.
- Render guidance only from successful results. If API invariants change, replace zero-score inference with explicit metadata rather than silently mislabeling results.
- Use accessible links and static inline messages. Tests must verify actual API/UI agreement as well as component states.

## Acceptance criteria

1. An account without usable preferences sees Community picks with a working Choose your preferences action (new-user/empty-preference component cases).
2. Nonempty all-zero trending results show Fresh picks, preserve order and explain fallback; a short positive-score result is not mislabeled (cold-start/active-page cases).
3. A successful empty catalog provides browse/share guidance distinct from genuine preference nonmatches (empty-installation and nonmatch cases).
4. Loading and API errors do not display successful-empty onboarding; an error retains Retry and can recover (loading/error/retry cases).
5. Existing profile/account changes still clear obsolete suggestions while independent cards, controls and feed behavior remain usable (existing discovery reset/regression coverage).
6. On a fresh real-API test database, an unengaged recipe and a user without preferences produce both fallback labels, and the profile setup link opens preference editing (browser cold-start onboarding journey).

### Recorded verification

Original implementation PR #101 contains the guidance and tests. Five behavior cases failed and fifteen passed before implementation; all twenty discovery component/client cases passed afterward. Historical checks after updating from main: 120 frontend tests, production build and five browser integration cases passed. These are historical results, not a new test run for this documentation-only correction.
