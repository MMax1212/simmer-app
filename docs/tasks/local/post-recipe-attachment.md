# Attach a library recipe while publishing

Submitted from Ulises, based on main e317650. Unfinished PostgreSQL
work is preserved separately in the deployment-readiness task-3 stash.

## Behavior

- Create post offers an optional Attach a recipe picker.
- Fetch on demand from the authenticated My Recipes endpoint with include_saved=true.
- The opt-in library contains the current user's created recipes and SavedRecipe bookmarks;
  unrelated recipes and other accounts' private saves are excluded. Owned-and-saved rows
  appear once. The existing My Recipes default remains author-only for editing/deleting.
- Load 20 choices at a time using a sentinel row; allow older pages without losing selection.
- Native select supports keyboard use and No recipe attached removes the selection.
- Publish passes the selected ID (or null). Existing post/feed handling displays the link.
- A picker load failure offers retry, preserves the draft and permits an unattached post.
- Photo upload, media validation, login protection and duplicate-submit guards are retained.

## Test rationale

Before implementation, the library privacy/deduplication test and three UI cases failed;
unauthenticated access already correctly failed. Tests now exercise created/saved membership,
private account isolation, duplicates, unchanged default queries, pagination, selected IDs,
removal state and retry without draft loss. Comments explain the risks behind each group.

The browser case creates recipes under two real accounts, bookmarks another author's
recipe through the API, selects it in the form and verifies the published feed's recipe
ID and visible detail link. This checks real persistence beyond mocked picker choices.

Verification: 324 backend tests passed; 213 frontend tests passed with maxWorkers=2;
production build passed; all seven browser tests passed. The initial parallel frontend
run hit a five-second timeout in an existing recipe-form case; the full rerun passed
without changing tests or timeout settings. Peer review and merge remain pending.
This submission does not update main or deployment-readiness.
