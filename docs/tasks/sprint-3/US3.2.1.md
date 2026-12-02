---
id: US3.2.1
story: US3.2
sprint: 3
assignee: Ulises Diaz
estimate_hours: 3
---

# Update and delete posts with author-only authorization

## Description

Serves US3.2 (edit and delete existing posts). Implement the backend update and deletion endpoints assigned in Sprint 3 Plan Section 6. This task covers API behavior and validation; the action menu, editing modal and broader lifecycle acceptance suite belong to US3.2.2, US3.2.3 and US3.2.4.

## Specs

- PUT /api/v1/posts/{id} returns 200 with PostResponse. It replaces editable fields: caption and image_url are required; omitted media_type defaults to image; omitted recipe_id defaults to null and detaches an existing recipe link.
- Caption length is 1–2000 and image_url length is 1–1000; neither may be whitespace-only. Media locations retain the existing URL/path/data-string compatibility.
- Unknown fields, including id and author_id, return 422. Author identity and created_at remain unchanged; updated_at advances on success.
- A non-null recipe_id must exist; otherwise return 404 before modifying the post.
- DELETE /api/v1/posts/{id} returns an empty 204 response; a subsequent read returns 404. Existing cascades remove likes, comments and bookmarks while preserving linked recipes and users.
- Both endpoints require authentication (401). Authenticated non-authors, including other admins, receive 403. Missing posts return 404.
- Interfaces: backend/app/api/posts.py, PostUpdate in backend/app/schemas/post.py, and backend/tests/test_US3_2_1.py. Tests use authenticated API requests and SQLAlchemy reads to verify persistence and cascades.

## Requirements

- Use the existing authentication, post model, schema validation and relational cascades. Do not introduce an admin ownership override, new migration or frontend behavior.
- Validate the entire replacement, including recipe existence, before persisting changes. Rejected writes must leave the stored post unchanged.
- Preserve authorship, creation timestamps, linked recipe records and user accounts.
- Keep existing backend tests passing and use isolated test databases.

## Acceptance criteria

1. An author's valid PUT persists the new caption/media and returns 200; author and created_at are preserved, and an omitted recipe_id detaches the link (test_update_and_detach_recipe).
2. Unauthenticated PUT and DELETE return 401 (test_auth_required).
3. Another user or another admin cannot modify the post; both methods return 403 (test_only_author_can_modify).
4. PUT and DELETE for a missing post return 404 (test_missing_post).
5. Blank, oversized or unknown-field updates return 422 without partially changing the stored record (test_invalid_update_is_atomic).
6. An unknown recipe link returns 404 without changing the post (test_missing_recipe_does_not_partially_update).
7. Author deletion returns 204, removes the post and dependent engagement, and preserves the linked recipe and user accounts (test_delete_cleans_dependents_but_preserves_recipe).

### Recorded verification

Implementation evidence: PR #46. The original 20 task cases failed with 405 before the endpoints existed, then all 20 passed. The full backend suite at this increment passed 131 tests with one existing Starlette/httpx deprecation warning; diff whitespace checks passed. These are historical results, not a new test run for this documentation correction.
