---
id: US3.2.2
story: US3.2
sprint: 3
assignee: Ulises Diaz
estimate_hours: 3
---

# Show author-only post actions with deletion confirmation

## Description

Serves US3.2 (edit and delete posts) by providing the reusable PostActions component, an Edit callback and a confirmed deletion flow. Backend ownership enforcement is US3.2.1; the editing modal is US3.2.3. Production feed mounting was outside this increment in implementation PR #46. The initial plan individually assigned 3.2.1; this follow-on increment was implemented by Ulises. Issue #45 describes this UI despite its mistaken US3.3.2 title.

## Specs

- frontend/src/components/PostActions.tsx accepts postId, authorId, currentUserId (null for visitors), onEdit(postId) and onDeleted(postId).
- Show the action trigger only when authorId and currentUserId match. Edit closes the menu and calls onEdit without a network write.
- Delete opens a named confirmation dialog with initial focus on Cancel. Cancel and Escape make no request; Tab remains within the dialog. Closing restores trigger focus.
- Confirm calls the shared authenticated DELETE /api/v1/posts/{id} client in frontend/src/services/api.ts. Immediately lock duplicate submissions and disable pending controls.
- Invoke onDeleted only after server success. On an API error retain the dialog, show the error and permit retry. Ignore asynchronous completion after unmount.
- Dismiss the dropdown on Escape or an outside click.
- Component and API-client behavior are verified in frontend/src/test/PostActions.test.tsx.

## Requirements

- Reuse existing authentication and the central API client; UI visibility does not replace backend authorization.
- Preserve the parent callback contract so the host can open the separate edit modal or remove a deleted card.
- Maintain keyboard focus containment and cancellation without destructive side effects.
- Do not create a duplicate feed, new backend endpoint, migration or dependency. Existing frontend tests must continue to pass.

## Acceptance criteria

1. Visitors and non-authors see no action trigger; the author can open it (parameterized visibility cases).
2. Choosing Edit closes the menu and calls onEdit with the post ID without a network request (opens author actions and hands Edit to the parent without a network request).
3. Choosing Delete requires confirmation; cancelling sends no DELETE (requires confirmation and allows cancellation without deletion).
4. Confirm sends the authenticated DELETE and invokes onDeleted only after success (deletes with authentication only after confirmation and notifies the parent).
5. A failed DELETE displays its error and permits retry without prematurely invoking onDeleted (shows API errors and permits retry without notifying the parent prematurely).
6. Repeated confirmation clicks during a pending request produce a single deletion request (locks duplicate clicks until the deletion response arrives).
7. Escape cancels the dialog and keyboard focus remains contained while it is open (supports Escape and traps confirmation keyboard focus).
8. Escape or an outside click closes the dropdown (dismisses the dropdown with Escape or an outside click).

### Recorded verification and integration boundary

Implementation PR #46 contains the component and tests. The initial stub produced six expected failures and two passing visibility cases; implementation plus dropdown dismissal coverage produced nine passing component cases. The full frontend suite at this increment passed 55 tests and the production build. These are historical results. This correction does not claim production feed integration was part of the original component increment.
