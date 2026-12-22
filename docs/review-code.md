# Code Review: M4.5 Stages 1 and 2

- **Date:** 2026-12-22
- **Scope:** `m4.5-development-visual` compared with `main`: Stage 1 (committed, `b0a841e`) and Stage 2 (not committed at the time of review)
- **Plan reviewed against:** [jarvis.md](jarvis.md)

## Verdict

**No important findings.** Nothing found should stop Stage 2 from being committed. The three minor points below did not affect data and have since been fixed.

## Minor findings (all fixed)

### 1. Opening a page in a new tab scrolls the current page to the top
- **Where:** `frontend/src/shell/Navigation.tsx`, the `onClick` on each menu link
- **What happens:** Cmd-click (Ctrl-click on Windows and Linux) opens the link in a new tab, but the handler still runs, so the page you stayed on jumps to the top. Confirmed in a browser.
- **Fixed:** the scroll is skipped when `metaKey`, `ctrlKey` or `shiftKey` is held. A new test covers it.

### 2. The current page is hard to tell without colour on phones
- **Where:** `frontend/src/shell/Navigation.tsx`, the bottom bar styles
- **What happens:** on desktop the current page has a filled background. On phones it differs only by cyan text and a slightly heavier font, while the plan says meaning is never carried by colour alone. Screen readers are not affected, because `aria-current` is set.
- **Fixed:** a line now marks the current item at the top of the bar.

### 3. An outdated comment
- **Where:** `frontend/src/hooks/useHash.ts`
- **What happens:** the comment says "Enough routing for two pages", but there are five. It was there before M4.5.
- **Fixed:** the number is gone.

## Checked and found sound

- **Scope:** no backend file, package, API call, route or recommendation wording changed.
- **Existing tests:** none were edited. Four were added: one for `LoadError` and three for the shell, including the one for finding 1.
- **Backend status:** a slow earlier check cannot overwrite a newer one, and the listener is removed on unmount.
- **Drafts:** `DayPage` is still keyed by the hash, so a draft for one date cannot reach another. The status check on window focus does not remount the page, so an open form keeps its text.
- **Load errors:** `LoadError` keeps the original wording, the retry action and the Cancel button in the "Plan tomorrow" editor. Tasks still retries both of its loads.
- **Skip button:** it moves focus without touching the hash.
- **Layout:** the phone header has no blur, so the bottom bar is fixed to the screen as intended.

## Checks run

| Check | Result |
|---|---|
| Frontend tests | 72 passed, 14 files (after the fixes) |
| Build and type check | Clean |
| Lint | Clean |
| Browser, 375, 768 and 1440 px, sample data | No sideways scrolling, no page errors |
| Lowest measured text contrast | 6.6:1 (target 4.5:1) |

## Limits of this review

- The browser contrast measurement does not include the background light. Its effect was calculated separately and stays above the target.
- Only Chromium was used. Safari and Firefox were not checked, and neither was a real phone.
- The browser checks used made-up data, not the running backend.
- Backend tests were not rerun, because no backend file changed.
- Leaving a page still discards an unsaved plan or review. This is the known limitation in the README, not something M4.5 introduced.

## Recommendation

Stage 2 is ready to commit.
