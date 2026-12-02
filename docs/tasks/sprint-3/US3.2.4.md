---
id: US3.2.4
story: US3.2
sprint: 3
assignee: Ulises Diaz
estimate_hours: 4
---

# Verify post editing and deletion across persisted API requests

## Description

Serves US3.2 by adding backend integration acceptance coverage for author-only post updates, validation atomicity and deletion cascades. This follow-on increment extends US3.2.1's 20 API cases with 16 migrated-database cases in implementation PR #46. Connecting PostActions/PostEditModal to the production feed and full browser lifecycle journeys are outside this increment.

## Specs

- backend/tests/test_US3_2_4.py exercises PUT, GET and DELETE /api/v1/posts/{id} with a temporary SQLite file initialized through Alembic migrations. Application connections enable foreign keys; each HTTP request receives a fresh SQLAlchemy session.
- An author update persists across a later GET. Author deletion returns 204; reading, repeating deletion or updating the removed post returns 404.
- Invalid tokens, deactivated accounts and another user are denied without changing committed content; cross-user writes return 403.
- Null values, forged timestamps and incomplete PUT bodies return validation errors without modifying the stored record. Maximum-length valid caption/media values are accepted.
- Full replacement preserves server-owned identity, defaults omitted media_type to image and clears an omitted recipe_id.
- Deleting a post removes other users' dependent likes, comments and bookmarks for that post while retaining unrelated posts/engagement, linked recipes and user accounts.
- Reuse existing backend/tests/test_US3_2_1.py for baseline auth, ownership, missing-resource, body-validation, recipe-link and cascade behavior.

## Requirements

- Exercise real FastAPI routes, SQLAlchemy persistence and migrated schema instead of mocking the lifecycle service.
- Isolate tests from user databases and restore dependency overrides after each fixture. Fresh request sessions must prevent cached ORM state from hiding persistence failures.
- Add acceptance coverage for existing production behavior without manufacturing a source bug or weakening assertions.
- Keep application source, schema and frontend unchanged in this test increment. Existing backend regression tests must pass.

## Acceptance criteria

1. An edited post is read back through a fresh request, then deletion makes subsequent GET, DELETE and PUT return 404 (test_edit_persists_across_requests_then_delete_is_final).
2. Invalid-token, deactivated-account and cross-user writes are rejected and a fresh read confirms the committed post is unchanged (test_denied_writes_leave_committed_post_intact).
3. Null editable fields and forged timestamps are rejected without changing persisted content (test_invalid_edit_does_not_change_persistent_record).
4. Deletion removes engagement belonging to other users only for the deleted post; another post, its engagement, the recipe and user accounts survive (test_delete_cleans_other_users_engagement_without_touching_other_posts).
5. Omitting either required caption or media content rejects the PUT and preserves the post (test_put_requires_complete_editable_content).
6. Maximum-length valid values succeed, omitted optional fields follow full-replacement defaults, and stored authorship/creation time remain intact (test_maximum_lengths_and_full_replacement_defaults).

### Recorded verification and integration boundary

All 16 added cases passed, and the then-current backend regression suite passed 147 tests with one existing Starlette/httpx deprecation warning. No production source change was needed; diff whitespace validation passed. These are historical results from the increment in PR #46. Frontend component behavior has separate PostActions/PostEditModal tests; full browser lifecycle acceptance was pending feed-card integration and is not established by these backend cases.
