# Code Review: M4.5

Newest review first.

## Review 3: Stages 6 to 11

- **Date:** 2026-12-23
- **Scope:** the redesign from Stage 6 to Stage 11. Stage 11 was not committed at the time of review
- **Plan reviewed against:** [jarvis.md](jarvis.md)

### Verdict

**No open findings.** Seven problems were found and fixed along the way. A second, independent review (`/code-review`) then found five more, all fixed on 2026-12-23. One of those could change a task's status without saying so.

### Found and fixed

1. **Late trading tasks were hidden** behind "Show" on the focus card (Stage 9). They now have visible counts, and appear in "Needs attention" with a label.
2. **"Nothing overdue or due today" could be untrue** when a trading task or a blocked task was late (Stages 9 and 10).
3. **A raw colour** was used for the date on the focus card (Stage 9). It is now the token `pill`.
4. **The greeting crowded the command input** with a name in it (Stage 9). It now fits on one line on desktop.
5. **One long list stretched all three cards** (Stage 10). Lists now scroll inside their card.
6. **Text was cut off at 768 px:** the command input and the task filters (Stage 11).
7. **Forms looked different from the other cards** (Stage 11).

### Found by the independent review, and fixed

8. **A quick second tick on the dashboard was lost** while the first was being saved. Ticks now show at once and are saved one after another.
9. **After midnight the dashboard stayed on yesterday** while the top bar showed the new date. It now loads again. Planning only says that the date has changed and offers a button, because reloading could take away an unsaved plan.
10. **The date stayed missing after "Try again".** Every "Try again" now reads the date again.
11. **"Offline" stayed after a retry** on every page except the dashboard. Every "Try again" now checks the backend.
12. **Unticking a task always made it "To do",** even if it had been blocked or in progress. It now gets its earlier status back. The server does not store that status, so this works until the page is left.

### Checks run

| Check | Result |
|---|---|
| Frontend tests, build, type check and lint | 106 tests passed, all clean |
| Backend tests | All passed |
| All five pages from 375 to 1920 px, with normal and very long content | No sideways scrolling, no page errors |
| Text contrast at the same widths, forms open, measured from the pixels behind the text | Lowest 5:1 (target 4.5:1) |
| Keyboard, all five pages | Every control reached, visibly outlined and not covered |
| Reduced motion | Nothing moves |
| Create, plan, tick, reopen, review and delete, with a real backend on `paios_test` | All worked |
| Backend stopped | Every page says so |

### Limits of this review

- The fixes for findings 8 to 12 were tested, but not reviewed independently.
- "Reopen" on the Tasks page still means "To do". The status list beside it offers the others.
- Only Chromium was used. Safari, Firefox and a real phone were not checked.
- Every control was reached by keyboard, but only the dashboard tick was operated with it.

---

## Review 2: Stages 3 to 5

- **Date:** 2026-12-23
- **Scope:** everything after Stage 2 (`ab2fd23`): Stage 3 (committed, `37cd5a9`), and Stages 4 and 5 (not committed at the time of review)
- **Plan reviewed against:** [jarvis.md](jarvis.md)

### Verdict

**One important finding and eight minor ones, all fixed on 2026-12-23.** None of them could lose or change data. The descriptions below show the code as it was reviewed.

### Important finding

#### 1. The area ring can show the wrong picture
- **Where:** `frontend/src/features/dashboard/AreaRing.tsx`, `strokeDasharray`
- **What happens:** a fixed gap of 3 is subtracted from every segment. An area with less than about 0.9% of the open tasks gets a negative length, which SVG treats as invalid, so that area's colour is drawn around the whole ring. With one task in an area, this starts at about 110 open tasks. The numbers in the list stay correct.
- **Confirmed:** with 1,200 of 1,203 tasks in Software Engineering, the ring was entirely Trading's colour.
- **Suggested fix:** never let a segment be shorter than 1, and add a test with one very small area.
- **Fixed:** the smallest share is drawn at about 2% of the ring, so no length can be negative. New test with one task out of about 1,200.

### Minor findings

#### 2. "Systems offline" can stay after the dashboard has recovered
- **Where:** `frontend/src/hooks/useBackendStatus.ts` and `DashboardPage.tsx`
- **What happens:** "Try again" reloads the dashboard but not the status. If the backend was still starting, your tasks appear beside a red orb that says PAIOS cannot reach its backend, until you leave the window and return. Confirmed.
- **Suggested fix:** check the status again when the user retries.
- **Fixed:** "Try again" also repeats the status check. New test.

#### 3. The panel promises content that failed to load
- **Where:** `frontend/src/features/assistant/AssistantPanel.tsx`
- **What happens:** if the backend is up but the dashboard request fails, "Here is what matters today." appears beside "Could not load the dashboard". Confirmed.
- **Suggested fix:** use a line that is true either way.
- **Fixed:** the line is now "PAIOS is connected to its backend."

#### 4. The greeting goes out of date in an open tab
- **Where:** `frontend/src/features/assistant/AssistantPanel.tsx`
- **What happens:** a tab opened at 9:00 still said "Good morning" at 19:00, even after returning to the window. Confirmed.
- **Suggested fix:** keep the hour in state and update it when the window regains focus.
- **Fixed:** the hour is checked once a minute, which also covers a visible tab that never loses focus. New test.

#### 5. The two orbits move together instead of against each other
- **Where:** `frontend/src/features/assistant/Orb.tsx`
- **What happens:** the reversed direction is overwritten by the animation's own setting. Confirmed: both report `alternate`.
- **Suggested fix:** define a second, reversed animation in `index.css`.
- **Fixed:** a second animation, `sway-back`, runs in reverse. The browser reports `alternate` and `alternate-reverse`.

#### 6. Very long task titles push the orb and greeting down
- **Where:** the dashboard grid in `frontend/src/App.tsx`
- **What happens:** on wide screens they are centred against the focus card, so a very tall card moves them towards the bottom of the screen. Confirmed with extreme titles; normal ones look fine.
- **Suggested fix:** align the panel to the top, with a little space above it.
- **Fixed:** the panel is still centred beside the focus card, but only up to a fixed height. Aligning it to the top left a large gap under the orb with normal titles.

#### 7. The wavy lines can run behind text
- **Where:** `frontend/src/shell/AppShell.tsx`
- **What happens:** the lines stay fixed at the bottom of the window, so text without a card can pass over them while scrolling. Confirmed.
- **Suggested fix:** make them fainter, or keep them behind the sidebar only.
- **Fixed:** the lines moved into the sidebar, below the menu.

#### 8. The dashboard error looks out of place on wide screens
- **Where:** `frontend/src/features/dashboard/DashboardPage.tsx`
- **What happens:** when loading fails, the message floats beside the orb with no card around it. Confirmed.
- **Suggested fix:** show the loading and error messages in a card.
- **Fixed:** the loading and error messages have a card.

#### 9. The plan describes wording that is gone
- **Where:** `docs/jarvis.md`, "Orb" and "Assistant status"
- **What happens:** it says the panel shows "Systems online" and always writes the state beside the orb. Stage 5 replaced that with a greeting; when online, the state is written only at the top of the page.
- **Suggested fix:** update both lines.
- **Fixed:** both lines are updated.

### Reported but not confirmed

- **"See projects" and "Create one" could open the next page partway down,** because they lack the scroll handler the menu links use. In a 375 px test, "See projects" opened Projects at the top. Adding the handler would only make the links consistent.

### Checked and found sound

- **Scope:** no backend file, package, API call, route or recommendation wording changed.
- **One request:** the dashboard still loads once and shares the data. The widgets load nothing themselves.
- **Honest wording:** the command input is disabled and explained, and the shortcuts are ordinary links to real pages.
- **Difficult data:** an empty dashboard, a failed load, a stopped backend and very long words cause no sideways scrolling and no page errors.
- **Reduced motion:** nothing on the dashboard moves when it is on.

### Checks run

At the time of the review:

| Check | Result |
|---|---|
| Frontend tests | 79 passed, 15 files |
| Build, type check and lint | Clean |
| Browser, 375 to 1536 px, sample data | No sideways scrolling, no page errors |
| Lowest measured text contrast | 6.8:1 (target 4.5:1) |

The existing tests missed finding 1 because none of them uses a very small area.

After the fixes: 82 tests pass in 16 files, build and lint are clean, and the browser checks above were repeated with no sideways scrolling, no page errors and the same lowest contrast.

### Limits of this review

- Only Chromium was used, with made-up data. Safari, Firefox and a real phone were not checked.
- The contrast measurement does not include background gradients or the wavy lines.
- Backend tests were not rerun, because no backend file changed.

---

## Review 1: Stages 1 and 2

- **Date:** 2026-12-22
- **Scope:** `m4.5-development-visual` compared with `main`: Stage 1 (committed, `b0a841e`) and Stage 2 (not committed at the time of review)
- **Plan reviewed against:** [jarvis.md](jarvis.md)

### Verdict

**No important findings.** Nothing found should stop Stage 2 from being committed. The three minor points below did not affect data and have since been fixed.

### Minor findings (all fixed)

#### 1. Opening a page in a new tab scrolls the current page to the top
- **Where:** `frontend/src/shell/Navigation.tsx`, the `onClick` on each menu link
- **What happens:** Cmd-click (Ctrl-click on Windows and Linux) opens the link in a new tab, but the handler still runs, so the page you stayed on jumps to the top. Confirmed in a browser.
- **Fixed:** the scroll is skipped when `metaKey`, `ctrlKey` or `shiftKey` is held. A new test covers it.

#### 2. The current page is hard to tell without colour on phones
- **Where:** `frontend/src/shell/Navigation.tsx`, the bottom bar styles
- **What happens:** on desktop the current page has a filled background. On phones it differs only by cyan text and a slightly heavier font, while the plan says meaning is never carried by colour alone. Screen readers are not affected, because `aria-current` is set.
- **Fixed:** a line now marks the current item at the top of the bar.

#### 3. An outdated comment
- **Where:** `frontend/src/hooks/useHash.ts`
- **What happens:** the comment says "Enough routing for two pages", but there are five. It was there before M4.5.
- **Fixed:** the number is gone.

### Checked and found sound

- **Scope:** no backend file, package, API call, route or recommendation wording changed.
- **Existing tests:** none were edited. Four were added: one for `LoadError` and three for the shell, including the one for finding 1.
- **Backend status:** a slow earlier check cannot overwrite a newer one, and the listener is removed on unmount.
- **Drafts:** `DayPage` is still keyed by the hash, so a draft for one date cannot reach another. The status check on window focus does not remount the page, so an open form keeps its text.
- **Load errors:** `LoadError` keeps the original wording, the retry action and the Cancel button in the "Plan tomorrow" editor. Tasks still retries both of its loads.
- **Skip button:** it moves focus without touching the hash.
- **Layout:** the phone header has no blur, so the bottom bar is fixed to the screen as intended.

### Checks run

| Check | Result |
|---|---|
| Frontend tests | 72 passed, 14 files (after the fixes) |
| Build and type check | Clean |
| Lint | Clean |
| Browser, 375, 768 and 1440 px, sample data | No sideways scrolling, no page errors |
| Lowest measured text contrast | 6.6:1 (target 4.5:1) |

### Limits of this review

- The browser contrast measurement does not include the background light. Its effect was calculated separately and stays above the target.
- Only Chromium was used. Safari and Firefox were not checked, and neither was a real phone.
- The browser checks used made-up data, not the running backend.
- Backend tests were not rerun, because no backend file changed.
- Leaving a page still discards an unsaved plan or review. This is the known limitation in the README, not something M4.5 introduced.

### Recommendation

Stage 2 is ready to commit.
