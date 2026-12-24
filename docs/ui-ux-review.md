# Readers Club UI and UX review

24 December 2026 · Based on local main

**Start with two reader tasks.** Make it clear when the library failed to load, then let readers open a book they find. The current page works well for answering “What are we reading?” but gives someone asking “What should we read next?” little information beyond a cover, title and author.

## Scope and evidence

I inspected the existing local frontend build in headless Edge at 1440 × 1100 and in a 390 × 1100 iframe. The signed-out preview used 14 synthetic records, a long synopsis, placeholder covers and fallback fonts. Positions below describe that sample. Recheck with the club’s actual covers and web fonts before fixing dimensions.

I traced search, loading, statistics and admin actions in the React source. Failure scenarios and admin workflows are code-review findings. I did not exercise production, change club data, run assistive technology or conduct user interviews. Priorities reflect likely task impact and frequency.

## What to preserve

- The page starts with the shared read. The dark navigation bar and light reading area separate site controls from the book.
- Search accepts title, author or participant and treats е and ё alike. Keep the visible status filters and their programmatic selected state.
- Expandable descriptions and incremental loading of finished books keep a long archive manageable. Keep the explicit edit mode and the separate delete confirmation.

## First priority

### 1. Distinguish an unavailable library from an empty one

[BooksProvider](../frontend/src/context/books-context.tsx) records fetch errors, but [HomePage](../frontend/src/components/home-page/home-page.tsx) only presents loading feedback. On first failure, the empty arrays can suggest there is no current book and no search result. After a successful edit, a failed refresh can leave old details on screen.

Show one prominent message with «Не удалось загрузить книги» and a «Повторить» button. Suppress empty sections until the first successful response. On a failed refresh, keep the last results with «Данные могут быть устаревшими». Retry the read only.

**Check** — Mock a failed initial request, a successful empty response and a failed refresh after saving. Each should look distinct. Retrying must never repeat the save.

### 2. Let readers inspect a search result

The [library cards](../frontend/src/components/library-swiper/library-swiper.tsx) have no public action. A reader who finds a planned title cannot read its synopsis here. A participant search also leaves the matching participant invisible on the card.

Make the title and cover a single accessible button opening a read-only detail dialog. Show the full title, author, participant, status, applicable rating and description. Keep the edit pencil a separate control. Reuse the existing full-screen dialog pattern on phones.

**Check** — Search by participant, select «В списке», open a result with Enter and close with Escape. Focus should return to that book with query, filter and carousel position intact. Repeat by touch.

## Next improvements

### 3. Give the book title more prominence and shorten the path to search

In the desktop preview, the largest text was «Выбранная книжка». The actual title followed the author on a smaller line. On the phone, the section label took two lines, the synopsis preceded the cover, and search began around 1,060 px down. The missing-cover graphic alone occupied about 315 px vertically.

In [CurrentBook](../frontend/src/components/current-book/current-book.tsx), use «Сейчас читаем» as a small label, the title as the main heading and the author as a byline. Try a thumbnail beside the title on phones, followed by four lines of synopsis and «Читать дальше». Reserve less space for a missing cover. On desktop, try a narrower text column around 65–75 characters per line.

**Check** — At 390 × 844, aim to expose the library search or a visible «К библиотеке» shortcut without scrolling. Test a long title at 320 px and enlarged text before settling on spacing.

### 4. Make filtered results easier to understand

At 390 px the search hint cut off mid-word. The carousel loops above eight matches and gives no total, so a reader can pass the same books twice without knowing how many remain.

Use a persistent «Поиск» label with the shorter hint «Название, автор, участник». Show a result count beside the filters and announce changes politely. Offer «Сбросить фильтры» on zero matches. For large sets, offer a wrapping grid through «Показать все» so users can scan without dragging.

**Check** — Try 0, 1, 8 and 9 matches. Confirm the count matches both criteria, reset clears both, and keyboard users can reach the last result.

### 5. Explain partial success when changing books

The [approval handler](../frontend/src/components/home-page/home-page.hooks.ts) finishes the current book before starting the next one. It already refreshes after failure. A generic error still leaves the organizer guessing whether the rating was saved.

If refreshed data confirms the old book is finished and none is current, say «Оценка сохранена. Не удалось начать следующую книгу». Keep the proposed title visible and offer «Начать чтение». If the refresh fails, ask to reload status before offering another write.

**Check** — Simulate a successful finish and failed start. Recovery should send only the start request. If another book has become current, show that change and require a fresh selection.

### 6. Provide exact statistics without relying on the chart

The [statistics dialog](../frontend/src/components/statistics-dialog/statistics-dialog.tsx) renders a canvas without an equivalent data table. The first open can also appear unresponsive while the chart code loads because the loading fallback is empty.

Show a titled dialog immediately with «Загружаем статистику…». Add a table with participant, count and mean rating using the same calculations as the chart. Explain which books count toward each metric and distinguish missing ratings from zero. Give the ✕ button the accessible name «Закрыть».

**Check** — Throttle the first open. Then find a participant’s exact average using only the keyboard and a screen reader. Compare the table with both chart modes, including a participant with no ratings.

## Suggested rollout

Ship load recovery independently. Next, pair book details with the shorter search hint and result count. Test the revised current-book layout with real content before changing the carousel. Verify the approval recovery with mocked responses before the next club selection.

For a quick usability check, ask members to identify the current title, find a planned book suggested by a particular participant, and explain its synopsis. Record where they hesitate, whether they need help and whether they can return to the same results. Use those observations to decide how much additional browsing UI is worthwhile.
