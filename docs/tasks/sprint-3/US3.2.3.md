---
id: US3.2.3
story: US3.2
sprint: 3
assignee: Ulises Diaz
estimate_hours: 3
---

# Edit existing post content in an accessible modal

## Description

Serves US3.2 by providing PostEditModal for editing an existing post's caption and media location. This follow-on increment was implemented by Ulises after the author action menu. US3.2.1 provides backend authorization; US3.2.2 opens the modal through its Edit callback. Production feed mounting and post creation are outside this increment in PR #46.

## Specs

- frontend/src/components/PostEditModal.tsx accepts a post snapshot (id, caption, image_url, media_type, recipe_id), onCancel and onSaved(updatedPost).
- Prefill editable caption and image_url fields. Preserve media_type and recipe_id when sending the full PUT /api/v1/posts/{id} through frontend/src/services/api.ts.
- Reject whitespace-only fields and enforce caption length 1–2000 and media-location length 1–1000. Preserve the backend's URL/path/data-string compatibility.
- Cancel and Escape invoke cancellation without sending a write. Initial focus is Caption, Tab stays inside the dialog, and closing restores trigger focus.
- Disable controls and synchronously lock repeated submissions while saving. On failure retain the draft, show the API error and allow retry. Call onSaved only with a successful response; ignore completion after unmount. A changed post ID resets the draft.
- Behavior and authenticated request payloads are exercised in frontend/src/test/PostEditModal.test.tsx.

## Requirements

- Use the shared API client and existing backend ownership checks; the host restricts entry to authors.
- Preserve the full replacement contract so editing the caption does not erase the recipe association or media type.
- Preserve cancellation, error recovery and keyboard accessibility. Do not introduce a new endpoint, migration, dependency or duplicate feed.
- Existing frontend component tests and the production build must remain passing.

## Acceptance criteria

1. Opening the modal shows the existing caption and media location; Cancel invokes cancellation without a write (prefills caption and media location and cancels without writing).
2. Saving sends an authenticated PUT with edited caption/image_url plus the original media_type and recipe_id, then reports the server record through onSaved (saves edited fields while retaining the existing media type and recipe link).
3. Blank caption or media input prevents a network write and shows validation feedback (parameterized blank-input cases).
4. A server error preserves the edits, displays the error and allows a successful retry (keeps edits on server error and permits retry).
5. Repeated Save clicks during an outstanding request produce one submission (blocks duplicate submissions during a pending save).
6. Keyboard focus stays within the modal, Escape cancels without writing, and closing restores focus (contains keyboard focus and supports Escape cancellation).

### Recorded verification and integration boundary

Implementation evidence is PR #46. Seven cases failed against the original empty modal and passed after implementation; the then-current full frontend suite passed 62 tests and the production build. These are historical results. The original component increment did not mount the modal in the production feed; this correction does not claim a full browser edit journey was delivered there.
