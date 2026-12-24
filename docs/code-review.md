# Readers Club code review

Reviewed commit `29c4ffb` on 2026-12-24. Scope includes the Spring API, MongoDB and GridFS writes, React workflows, tests and cover maintenance script. Paths below are relative to `backend/src/main/java/org/readersclub/` for Java and `frontend/src/` for TypeScript.

Backend `./mvnw -q verify` passed with Docker. Frontend `npm test` passed all 92 tests across six files. The scenarios below come from tracing the code and are suggested regression tests. They were not reproduced individually. No production data was accessed.

| Severity | Count | Impact |
|---|---:|---|
| Critical | 0 | No critical issue identified |
| High | 3 | Inconsistent reading state or lost data |
| Medium | 7 | Incorrect results, misleading feedback or blocked workflows |
| Low | 2 | Scaling and operational diagnostics |

## High

### H1. Starting a book can create multiple current books

`api/BookController.java:81–94`, `service/BookService.java:65–86,95–99`, `context/books-context.tsx:54–56`

With A in progress and B new, starting B succeeds because the start path checks only B. The edit path checks for another current book, but concurrent edits can both pass before either saves. React displays only the first matching book as current, so the next approval can rate an unintended book.

Enforce uniqueness with a partial unique index on status for documents in progress. Check existing data before creating it and map conflicts to HTTP 409. Test a sequential second start and simultaneous starts and edits of distinct books. Exactly one book should remain current.

### H2. Concurrent writes can silently undo a rating, edit or cover change

`service/BookService.java:65–99`, `service/CoverService.java:52–61`, `model/Book.java:21–30`, `components/home-page/home-page.hooks.ts:178–202`

Two requests can read the same book and save entire copies. If a cover upload reads a book in progress, a finish saves its rating and then the upload saves its copy, the book returns to progress without the rating. A stale browser edit also sends the complete old status even if the server reads a fresh copy. A failed refresh leaves editing enabled.

Use conditional field updates for transitions and cover changes. Require the revision seen by the editor on full edits and reject stale writes with a conflict message that prompts a reload. A server-only version check would miss edits from an old browser tab. Test overlapping upload and finish requests plus a stale edit from another tab.

### H3. A failed cover replacement or book deletion can destroy the only copy

`service/CoverService.java:52–63,73–90`, `service/BookService.java:49–52`

Replacing a cover without renaming the book normally reuses its filename. The service deletes that file before storing the replacement. If storage fails, the book still points at a missing file. Deleting a book also removes the cover before deleting the document. Concurrent uploads for identical slugs can both claim the same available name and overwrite each other's images.

Store under a unique immutable name, conditionally switch the reference and clean up unreferenced files after the database write succeeds. Delete the book before scheduling cleanup. Inject failures at storage and document deletion, then verify every surviving book still resolves its original cover. Race two uploads with matching slugs and verify their bytes independently.

## Medium

### M1. Failed logout looks successful

`context/auth-context.tsx:31–37`, `components/menu-app-bar/menu-app-bar.tsx:248`

The finally block clears the user even if the logout request never reaches the server. The menu ignores the rejected promise. On a shared computer, the next reload can restore the administrator session. Simulate an offline logout, reconnect and reload. Show an explicit unconfirmed logout state and offer retry until logout succeeds or a session check confirms the user is signed out.

### M2. A session expiry during cover upload hides a successful save

`components/home-page/home-page.hooks.ts:10–16,148–166,178–202`

If creation succeeds and the upload returns 401, the handler clears authentication but skips the refresh reserved for cover errors. The new book remains absent from the list, so an administrator can add it again after signing in. The edit flow has the same stale display. Track the successful first write independently, refresh on every subsequent upload failure and tell the user which step remains. Test a 201 followed by a 401 and verify only one creation occurs.

### M3. Selection survives approval and can leave an empty draw

`components/home-page/home-page.tsx:121–128`, `components/home-page/home-page.hooks.ts:72–77`, `components/book-selection-dialog/book-selection-dialog.tsx:83–99`

Select one book, approve it and reopen selection. Approval closes the parent dialog directly, bypassing the child's reset. The selected ID remains counted even though the book has left the new list. Confirm stays enabled, draws from an empty array and passes undefined to the random dialog, which renders nothing.

Reset selection and filters whenever the dialog closes. Derive the badge, enabled state and draw from the same eligible set. Verify reopening shows zero selected and a disabled confirmation button.

### M4. Random selection fails silently and can reopen after dismissal

`components/book-selection-dialog/book-selection-dialog.tsx:75–81,181–190`, `service/BookService.java:101–114`

The random button remains active with no new books. The API returns 404 and the uncaught rejection leaves the user without feedback. A delayed success can also open the separate result dialog after the picker closes. Disable empty and pending draws, handle errors inline and discard late responses on close. Test an empty list, a network failure and a delayed response after dismissal.

### M5. Keyboard users cannot select individual candidates

`components/book-selection-dialog/book-selection-dialog.tsx:151–160`

Cards are clickable Box elements without focus, keyboard handling or a programmatic selected state. Tab moves past the shortlist, leaving keyboard users unable to draw from a chosen subset. Use labelled checkboxes or toggle buttons with a visible focus indicator. Verify Space toggles a focused book and the checked state and count update together.

### M6. A corrupt file can replace a working cover

`utils/shrink-cover.ts:11–25`, `service/CoverService.java:47–50,93–95`

If browser decoding fails, compression returns the original file. The server accepts even a three-byte JPEG prefix with the expected MIME type. A truncated image can therefore replace a valid cover and return success. Distinguish decode errors from compression failures and validate image structure with bounded dimensions and resource use before replacement. Test a truncated JPEG and verify the prior cover remains readable.

### M7. Bulk recompression can overwrite a newer upload

`scripts/recompress-covers.sh:32–44,89–109`

The script backs up by filename and later replaces by filename without checking whether the original GridFS ID changed. An administrator replacing a cover between those steps can lose the newer image. The final filename check still passes. Run with cover writes paused or publish the compressed file under a new name and conditionally switch only unchanged references. Test by replacing one image between backup and apply in a disposable database.

## Low

### L1. Statistics repeatedly scan the entire library

`service/BookService.java:117–139`

The endpoint loads full documents and builds a temporary list for each tag. Work grows with books multiplied by distinct tags. Count in one pass or aggregate in MongoDB, preserving tags with zero qualifying books and descending order. Verify with a mixture of new-only and active tags.

### L2. Cover verification reports missing files as success

`scripts/recompress-covers.sh` final mongosh verification block

The check prints missing references but returns success even with a nonempty missing list. A runner relying on exit status can mark an incomplete operation successful. Exit nonzero after listing missing references and test with a book pointing at an absent file.
