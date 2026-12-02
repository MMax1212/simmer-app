---
id: US4.3.3
story: US4.3
sprint: 4
assignee: Ulises Diaz
estimate_hours: 4
---

# Display a scrollable trending-recipe carousel on Home

## Description

Serves US4.3 by showing the top five trending recipes above Home's existing timeline. Implements issue #63 in PR #99 using the public discovery contract from US4.3.2. Personalized recommendations, fallback badges, backend ranking changes and new dependencies are outside this increment. The 4-hour estimate comes from Sprint 4 Plan Task 4.3.3.

## Specs

- Home loads five cards from GET /api/v1/recipes/trending through frontend/src/services/api.ts without sending stored authentication. Preserve the server's order.
- Render Trending Recipes This Week above the existing timeline. Each card shows recipe details, author, cooking time, likes and cooking count, and links to the recipe detail page.
- Native horizontal scrolling supports touch and keyboard. Previous/Next buttons move the list in the corresponding direction; the scrollable list has visible keyboard focus. No autoplay or timed motion.
- Missing images use a text placeholder; failed images do not remove recipe text or navigation.
- Loading, successful empty results, errors and Retry are independent from timeline requests. A retry can recover; stale responses after retry/unmount cannot restore obsolete state.
- Server cold-start ordering is retained. Cold-start labels are US4.3.5, and recommendation cards are US4.3.4.
- Integration interfaces are frontend/src/pages/Home.tsx, frontend/src/components/TrendingCarousel.tsx, frontend/src/components/DiscoveryRecipeCard.tsx, api.getTrendingRecipes in frontend/src/services/api.ts, frontend/src/test/TrendingCarousel.test.tsx and the existing browser integration suite. Browser verification covers a 390px mobile viewport, horizontal movement and detail navigation.

## Requirements

- Reuse the central public API client and existing recipe detail routes. Do not send bearer credentials to public trending.
- Preserve Home's timeline behavior and keep its loading/errors separate. Endpoint mocks must return fresh response bodies for parallel requests.
- Use native scrolling and accessible controls without a new dependency, backend change or duplicate feed.
- Test comments explain regression risks and the limits of JSDOM; real-browser checks establish scrolling and layout behavior.

## Acceptance criteria

1. A successful public request uses limit=5 and displays the returned cards in server order above Home's timeline; request headers omit stored authentication (component ordering, Home placement and API-client cases).
2. A card with no image URL shows No photo yet while retaining its recipe detail link (requests five cards and preserves server order with recipe detail links).
3. Pending requests show loading; a successful empty response shows an empty state (loading/empty component cases).
4. A failed request shows an error and Retry; a successful retry displays cards without disrupting the feed (error/retry and existing Home/feed cases).
5. Previous/Next controls scroll in the requested direction, and a keyboard-focused list supports native interaction (component scroll-control cases).
6. At 390px width, the page has no horizontal overflow while the carousel moves horizontally and a recipe card opens its detail page (real-browser mobile carousel journey).

### Recorded verification

PR #99 is the original implementation evidence. Tests were added before the component and failed because it was absent, then passed after implementation. Historical checks after integrating main: 98 frontend tests, production build and three browser cases passed, including mobile carousel layout/navigation. These are historical results. This correction restores the missing estimate and required sections without changing UI, tests or history.

### Later image-layout fix

PR #122 later added a stable image-error placeholder to discovery and Explore cards. That follow-up is separate from the missing-photo behavior and tests in original PR #99; it is not claimed as original task grading evidence.
