# Profile post creation

Implemented on Ulises after updating it from the local main checkout. Main is not edited
or pushed by this increment. No backend or database-schema changes are required.

## Behavior

- Profile offers Add post, opening the authenticated /posts/new route.
- The form accepts a caption, photo/video type and an existing HTTP(S) media URL.
- Publish uses the shared API client and existing POST /api/v1/posts endpoint. The server
  chooses authorship; new posts are unlinked to recipes (recipe_id=null).
- Validate blank/long captions and invalid media URLs, prevent double submissions, keep
  drafts on failure and ignore late completions after unmount. Cancel returns to Profile.
- Success opens Global Community Feed and shows a success notice; Following normally does
  not include the author's own posts, so the redirect explicitly selects Global.
- Other users see the post in Global; followers see it in Following after a feed reload.
- Media upload and optional recipe attachment selection are outside this increment.

## Test rationale and verification

Six initial tests failed against an empty form scaffold before implementation. Tests cover
Profile entry, validation, authenticated payload without author IDs, successful feed routing,
retry without draft loss, duplicate-submit prevention and cancellation. Three additional
invalid-URL cases protect the programmatic-submit boundary. Comments explain each risk.

The real-browser journey checks login protection, publishes through Profile, observes the
actual Home Global feed, and verifies delivery to a second user's Following feed after a
real follow API call. It uses the disposable browser-test database, not local demo data.

Full frontend: 172 tests passed. Production TypeScript/Vite build passed. All six browser
tests passed, including publishing and delivery to a follower. Submitted from Ulises;
peer review and merge remain pending.
