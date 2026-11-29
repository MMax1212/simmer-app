---
id: US4.1.6
story: US4.1
sprint: 4
assignee: Bryan Moreno
estimate_hours: 4
---

# Write Automated Pytest and Vitest Suites Verifying Search Accuracy, Self-Search Exclusion, and Follow Button State Synchronization

## Description
Serves **US4.1** (*Friend Search & Network*). This task delivers comprehensive, end-to-end automated regression testing for the entire Friend Search & Network feature set (US4.1).

It verifies:
1. **Search Accuracy & Prefix Boundaries:**
   - Case-insensitive matching across mixed cases (`MARIO`, `mario`, `MaRiO`).
   - Prefix containment boundary tests (e.g. `q=mario` matches `mario_cooks`, does not match `chef_mario`).
   - Special character hygiene and whitespace trimming.
   - Deactivated account filtering (`is_active=False`).
2. **Self-Search Exclusion:**
   - Authenticated users are strictly excluded from their own search query results and suggested cooks carousel.
   - Unauthenticated callers are permitted to view public directory listings and search results.
3. **Follow Button State & Social Metric Synchronization:**
   - Accurate reflection of `is_following` boolean flag across search results, suggestions, and the directory grid.
   - Accurate aggregate computation of `followers_count` and `following_count` without $N+1$ query overhead.
   - Instant optimistic UI state transitions (+1 on follow, -1 on unfollow) with rollback handling on network failure.
   - Cross-component state consistency across Navbar dropdown, FindFriends directory, and SuggestedCooks carousel.

## Acceptance Criteria
1. Automated Pytest integration suite (`backend/tests/test_US4_1_6_search_and_network.py`) thoroughly tests backend edge cases (prefix boundaries, self-exclusion, pagination edge conditions, mutual follows ranking, count accuracy).
2. Automated Vitest suite (`frontend/src/test/US4_1_6_network_sync.test.tsx`) validates frontend state synchronization, optimistic count updates, self-follow button hiding, and cross-navigation consistency.
3. All existing and new tests pass 100% with zero regressions across backend and frontend suites.
4. Production build (`npm run build`) succeeds with zero errors.
