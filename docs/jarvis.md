# PAIOS M4.5: Visual Identity

The design decisions and stages for turning the PAIOS frontend into a personal command center. Work happens on the `m4.5-development-visual` branch, one stage at a time, with a review after each.

**Direction:** JARVIS + premium modern SaaS. Deep navy background, cyan and electric purple light, glass cards, a holographic orb and subtle motion. Futuristic, but still a professional tool.

## Status

| Stage | Deliverable | Status |
|---|---|---|
| 0 | Branch up to date with `main` | Done |
| 1 | Design tokens and dark theme | Done |
| 2 | Shell and navigation | Done |
| 3 | Dashboard widgets | Done |
| 4 | Orb and assistant status | Done |
| 5 | Command bar, and the layout from the reference image | Done |
| 6 | Remaining pages, accessibility, documentation | Done |
| 7 | Match the reference: frame | Done |
| 8 | Match the reference: orb and its states | Done |
| 9 | Match the reference: hero and focus card | Done |
| 10 | Match the reference: three cards and bottom bar | Done |
| 11 | Match the reference: other widths, pages, final check | Done |

## Ground rules

1. All M0 to M4 features keep working, including project deletion.
2. The Java focus policy decides what matters. The frontend shows its picks, order and reasons, and never recalculates them.
3. The interface never claims an AI ability that does not exist. The AI briefing arrived in M5.
4. API calls go through `src/api/`, as today.
5. No backend or database changes, and no new packages.
6. Existing tests pass. Roles, accessible names and wording stay the same unless a stage says otherwise.

## Design decisions

### Theme
- **Dark only.** A light/dark switch would double the visual checking for a single-user app.
- **Colours are named by purpose, not by hue.** Components ask for `danger`, not "red", so the look is tuned in one place: `@theme` in `src/index.css`.

| Token | Value | Use |
|---|---|---|
| `canvas` | `#020714` | Page background, inputs |
| `surface` | `#0b152b` | Cards and forms |
| `raised` | `#17264a` | Hover, neutral badges, bar tracks |
| `line` | `#213660` | Separators and card borders |
| `control` | `#6277ab` | Borders of buttons and inputs |
| `ink` | `#eaf0ff` | Main text |
| `muted` | `#a4b0d4` | Secondary text |
| `accent` | `#4bcbff` | Primary buttons, focus ring, progress |
| `on-accent` | `#04121a` | Text on `accent` |
| `glow` | `#a78bfa` | Purple light only |
| `pill` | `#4a2bb5` | Behind the date on the focus card, with `ink` on top |
| `danger` | `#ff8f9c` | Errors, overdue, delete |
| `warning` | `#ffc861` | Due today, blocked |
| `success` | `#5ee6a8` | Done, saved |
| `area-1` to `area-4` | `#199ec9` `#8a63e8` `#d55181` `#c98500` | One fixed colour per area in charts, never for text |

- **Two border colours.** `line` only separates. `control` is brighter, at least 3:1 against its background, because things you can use must be easy to find.
- **`glow` is only light.** On its own tint it reaches 4.4:1, too little for badge text.
- **Background light** (`ambient` in `index.css`) is a faint blue behind the orb and at the bottom left, and a faint purple at the bottom right. The strengths follow colours sampled from the reference image.

### Glass
- `glass` in `index.css` is a translucent, blurred panel. `CARD` and `LIST` in `src/components/styles.ts` build on it.
- **Shared styles instead of a `Card` component.** They have to work on lists as well as boxes, and buttons and inputs already use this pattern.
- **Never nest glass.** Each blur costs drawing time and weakens the text. Lists inside forms use a solid `canvas` background.
- Panels turn solid when the system asks for reduced transparency.

### Font
- Inter, as one variable font file in `src/assets/fonts/` with its open licence (48 KB). It needs no package, and a private app makes no request to Google.
- It covers Latin letters. Other scripts fall back to the system font.

### Orb
- **Inline SVG with CSS animation.** It is sharp at any size, needs no package and can be tested in jsdom.

| Option | Why not |
|---|---|
| CSS only | Rings and arcs are awkward to build |
| Canvas | Needs a drawing loop and a mocked context in tests |
| WebGL | A large library or hand-written shaders for one decoration |

- Only `transform` and `opacity` are animated, and motion stops when the system asks for reduced motion.
- The orb is decoration and hidden from screen readers. Connecting and offline are written as text beside it; online is written in the top bar.
- **It is drawn in the pixel coordinates of the reference image,** so any point can be compared with it directly. Its box is only as large as the sphere; the trails and the light reach outside it.
- **A beam joins the orb to the platform,** so the orb looks projected from it.
- **The two orbits move against each other,** using two named animations. A separate direction class was overwritten by the animation's own setting.

### Assistant status
- It shows only what is true: checking, online or unreachable, from the existing health check. Since M5, the button that generates the AI briefing is below it, with a notice of what is sent and to whom.
- **The panel has its own wording** instead of reusing `SystemStatus`: "Connecting…", "Systems offline", or a greeting with "What should we focus on today?" A question stays true when the dashboard itself fails to load. The header already announces the change, and a second copy would make screen readers say it twice.
- **The panel sits outside `DashboardPage`,** so it still shows the state when the dashboard cannot load.
- **The orb can look idle, listening, thinking or responding, and the app uses idle and, while a briefing is being generated, thinking.** The other two are unused. While developing, `#orb` shows all of them; that page is not part of the built app.
- The health check runs on load and again when the window regains focus, so it does not go stale in an open tab. Every "Try again" also repeats it, and reads the date again.
- The greeting checks the hour once a minute, so it stays right in a tab left open all day.

### Command bar and shortcuts
- The input is disabled, marked "Coming later", and says that commands are not available yet. It must not look as if it understands language.
- The shortcuts are plain links to existing pages, in a bar at the bottom of the dashboard.

### Reference image
The dashboard follows a reference design: large orb, greeting, focus card at the side, three cards, a bar at the bottom. These parts were changed or left out, because PAIOS has no data or feature behind them:

| In the image | In PAIOS |
|---|---|
| "Good evening" followed by a name | The name comes from `frontend/.env.local`, which Git ignores. Without it, the greeting has no name |
| "I'm here", "Ask PAIOS anything", microphone | No assistant exists yet: a disabled command bar, no microphone |
| Focus listed by area, with trading fourth | The server's three task picks with their reasons. Trading is a row without a number |
| Upcoming events | Overdue, due and blocked tasks on a timeline, then the next three with a later due date |
| "Continue Focus" | "Open today". There is no focus timer |
| "Try asking:" | "Go to:", because the buttons are links |
| "2 of 4 priorities on track" | A ring of open tasks by area, from real counts |
| Notifications, profile picture, Settings, Analytics | Left out |
| Date pill | The date is in the focus heading, from the server |

### Navigation and layout
- **One `<nav>`, styled two ways:** a sidebar on desktop and a bottom bar on phones. Two menus would duplicate links for screen readers and break tests.
- **The URL hash stays the router.** An ordinary `#main` skip link would open the dashboard, so skipping to the content uses a button that moves focus.
- **The phone header has no glass.** A blurred parent would trap the fixed bottom bar inside it.
- Choosing a page in the menu scrolls to the top, because the menu now stays in view while scrolling. The browser's Back button is left alone.
- The five menu icons are small inline drawings, so no icon package is needed.
- On wide screens the assistant is centred beside the focus card, up to a fixed height, so a very tall card cannot push it down.
- **The area ring draws tiny shares at about 2%,** so they stay visible. The list beside it has the exact numbers.
- The dashboard is a wide grid. Every other page keeps a readable width.
- **Dashboard order:** assistant and focus first, then the AI briefing if there is one, then plan, attention and areas, then the shortcuts. On phones they stack in the same order.
- **The first focus pick is highlighted** because the server put it first. The number says the same without colour.

### Data and state
- The dashboard makes three requests on load: `/api/dashboard`, `/api/days/today` for the names of the planned tasks, and `/api/tasks` for what is coming up. If the second fails, the plan card still shows its counts. If the third fails, only the coming tasks are missing. Widgets receive props and do not fetch.
- **The plan card is a working checklist.** Ticking a task sends the same request as "Complete" on Today, then all three requests run again, because the focus picks may change. Quick ticks show at once and are saved one after another. Unticking gives a task its earlier status back, until the page is left.
- **When the server's date changes,** the dashboard loads again. Planning only says so and offers a button, so an unsaved plan is never taken away.
- No global store, router, component library, animation library, icon package or theme provider.

## Target structure

```
src/
  shell/        AppShell, Navigation, TopBar, Ribbon, SystemStatus
  features/
    assistant/  AssistantPanel, Orb, CommandBar, Shortcuts (M5 added briefing/ beside it)
    dashboard/  DashboardPage + FocusPanel, PlanCard, AttentionPanel, AreaPanel
    day/ history/ projects/ tasks/
  components/   Badge, Form, LoadError, ProgressBar, Tick, styles.ts
  hooks/        + useBackendStatus, shared by the status text and the orb
```

## Stages

Every stage ends with all tests, the build and lint passing, a browser check at 375 px and 1440 px, and a review.

### Stage 0: Branch up to date (done)
- **Objective:** start from the current `main`, with project deletion and `CLAUDE.md`.
- **Result:** fast-forwarded to `e51b8d2`; all 68 existing frontend tests passed.

### Stage 1: Design tokens and dark theme (done)
- **Objective:** the whole app is dark and readable, with its layout unchanged.
- **Files:** `index.html`, `index.css`, `components/*`, colour classes in `App.tsx` and `features/**`, the font.
- **Created:** the colour tokens, `glass`, `CARD`, `LIST` and `LoadError`, which replaces seven copies of the "Could not load… Try again" block.
- **Removed:** `App.css`, `hero.png`, `react.svg`, `vite.svg` and `icons.svg`, which nothing used.
- **Tests:** one new test for `LoadError`; the existing 68 pass unedited.
- **Result:** no hard-coded light colours remain. The lowest text contrast measured in the browser was 6.6:1 against a target of 4.5:1, with no sideways scrolling.

### Stage 2: Shell and navigation (done)
- **Objective:** a sidebar on desktop, a bottom bar on phones, and light behind the glass.
- **Files:** `App.tsx`, `App.test.tsx`, `index.css`, `LoadError.tsx`, the top spacing of the five pages.
- **Created:** `AppShell`, `Navigation`, `SystemStatus`, `useBackendStatus`.
- **Tests:** three new ones: the status updates when the window regains focus, the skip button moves focus without changing page, and the menu scrolls to the top only when the page changes in this tab. The existing tests already cover reaching all five pages and marking the current one, and pass unedited.
- **Result:** checked in the browser at 375, 768 and 1440 px. There is no sideways scrolling, the bottom bar never covers the focused control or the last row, and the lowest measured text contrast is 6.6:1.

### Stage 3: Dashboard widgets (done)
- **Objective:** a command-center grid with the focus picks most prominent.
- **Files:** `src/features/dashboard/*`, `AppShell.tsx` (page width), `HistoryPage.tsx` (shared progress bar).
- **Created:** `FocusPanel`, `PlanCard`, `AttentionPanel`, `TradingPanel` and `AreaPanel`, with `Panel` and `TaskRows` shared between them, and `ProgressBar` in `components/`. `DashboardPage` keeps loading, errors and the add action.
- **Tests:** one new test for plan progress; existing dashboard tests pass unedited, including the one that allows a single request on load.
- **Result:** checked in the browser at 375, 768, 1024 and 1440 px, with no sideways scrolling. `reasons.ts` and the API calls are unchanged, so order, reasons and counts are still the server's.

### Stage 4: Orb and assistant status (done)
- **Objective:** the visual centrepiece, showing real system state.
- **Files:** `src/features/assistant/*`, `App.tsx`, animations in `index.css`.
- **Created:** `Orb` and `AssistantPanel`, which puts the state in words beside it.
- **Tests:** three new ones, one per state: the words are right, the briefing is called unavailable, and the orb is hidden from screen readers.
- **Result:** checked in Chromium at 375, 768, 1024 and 1440 px. The orb is still with reduced motion on and when the backend is unreachable. Scrolling measured 56 frames a second with the animation and 55 without, so it adds no measurable cost.

### Stage 5: Command bar and reference layout (done)
- **Objective:** follow the reference image, with the place for commands honestly labelled.
- **Files:** `features/assistant/*`, `features/dashboard/*`, `src/shell/*`, `App.tsx`, `index.css`, `components/styles.ts`, `components/Form.tsx`, `src/scroll.ts`.
- **Created:** `CommandBar`, `Shortcuts`, `greeting`, `Logo`, `AreaRing`. The Stage 4 orb was redrawn with orbits and a platform.
- **Tests:** three new ones: the input is disabled and explained, the greeting follows the hour, and a shortcut opens its page. The Stage 4 test follows the new wording. The review added three more: very small areas in the ring, the greeting in an open tab, and the status check on "Try again".
- **Result:** checked in Chromium at 375, 768, 1024, 1280 and 1536 px with no sideways scrolling. Lowest measured text contrast is 6.8:1. The area colours pass the colour-blindness checks.

### Stage 6: Remaining pages, accessibility and documentation (done)
- **Objective:** Today, History, Projects and Tasks feel like one product.
- **Files:** `src/features/{day,history,projects,tasks}/*`, `components/{styles.ts,LoadError.tsx}`, `README.md`, `docs/spec.md`, `docs/spec_diagram.md`, `CLAUDE.md`.
- **Change:** styling only, no logic. All pages share one title style, the same card spacing and slightly taller controls. Outcomes, filters, and loading, empty and error messages sit in cards, and the plan has a progress bar. On phones, buttons no longer squeeze the text beside them.
- **Tests:** the full suite passes unedited, including midnight recovery.
- **Result:** checked in Chromium at 375, 768, 1024, 1280 and 1536 px with no sideways scrolling; lowest measured text contrast 6.8:1. Creating, planning, completing, reviewing and deleting were done against the real backend with the test database, once by mouse at 1280 px and once with the keyboard alone at 375 px. Every control reached by keyboard had a visible outline and was not covered by the phone menu.

### Stages 7 to 11: Match the reference image
The first version followed the reference loosely. These stages make it the specification, measured at its own size (1536 by 1024). The image stays out of Git because it contains a personal name.

**Stage 7, frame (done)**
- **Objective:** the reference's colours, lit card edges, sidebar, top bar, ribbon and column widths.
- **Files:** `index.css`, `components/{styles.ts,Logo.tsx}`, `shell/*`, `App.tsx`, `dates.ts`, `user.ts`, `hooks/useToday.ts`.
- **The menu says Home and Planning** instead of Dashboard and Today, and the status says Online or Offline. The addresses are unchanged.
- **The date in the top bar is the server's,** from `/api/days/today`, because the browser never decides what day it is.
- **Your name and initials come from `frontend/.env.local`** (`VITE_USER_NAME`, `VITE_USER_INITIALS`), which Git ignores. Without the file, no name or badge is shown.
- **The ribbon belongs to the bottom of the page, not the window,** so it never scrolls behind text. This replaces the sidebar lines.
- **Left out:** Settings, Analytics and notifications, because they do not exist.
- **Tests:** one new test for the date and the badge. Existing ones follow the new wording.
- **Result:** the sidebar, date, badge and columns are within 4 px of the reference. Card heights follow in stages 9 and 10.

**Stage 8, orb (done)**
- **Objective:** the reference's glass sphere, trails, stars and rippled platform, as a live drawing with four states.
- **Files:** `features/assistant/{Orb,OrbStates,AssistantPanel}.tsx`, `components/Logo.tsx`, `index.css`, `App.tsx`, `shell/AppShell.tsx`.
- **SVG was enough,** so the canvas alternative was not needed. Soft light comes from gradients and wide faint lines instead of blur filters, which would be redrawn on every frame.
- **Tests:** one per state, and two showing that nothing moves without a backend.
- **Result:** 60 frames a second in Chromium with sample data. Still with reduced motion on and when offline.

**Stage 9, hero and focus card (done)**
- **Objective:** the reference's greeting, command input and compact focus rows, with the server's real picks.
- **Files:** `features/assistant/{AssistantPanel,CommandBar}.tsx`, `features/dashboard/{FocusPanel,DashboardPage,Panel}.tsx`, `reasons.ts`. `TradingPanel.tsx` is gone.
- **Each row shows one short line,** and "Why?" opens the full reason and the project. The order, the rules and the reasons are still the server's.
- **Trading is a row in the card but outside the numbered list,** because the rules never recommend it. "Show" opens its open tasks. Overdue and due-today counts stand beside the heading.
- **The greeting is sized to stay on one line** with a short name. A longer one wraps and moves the command input down.
- **"M4" in the image became the day the picks are for,** which also puts the date on phones.
- **Left out of the greeting:** "I'm here", because no assistant exists yet. The input is disabled and says "coming later".
- **Tests:** two new ones, for the name and for late trading tasks. Others follow the new heading and short lines, and still check the full reasons.
- **Result:** at 1536 by 1024 with sample data the page is 2 px taller than the reference. A note about inactive projects makes the card 23 px taller than in the image.

**Stage 10, three cards and bottom bar (done)**
- **Objective:** the reference's card positions, task tiles, timeline, larger ring and tall bottom bar.
- **Files:** `features/dashboard/{PlanCard,AttentionPanel,AreaPanel,AreaRing,TaskRows,Panel,DashboardPage}.tsx`, `features/assistant/Shortcuts.tsx`, `App.tsx`.
- **Planned tasks are tiles with a round tick.** They are still ordinary checkboxes, named by the task alone. The progress bar is gone from this card, because the count says the same.
- **"Needs attention" also shows what is coming up:** the next three tasks due after today, from the existing tasks API. This is a small new feature, chosen with the stage. Blocked tasks have their own list.
- **Trading appears in "Needs attention" with a label,** whether late, blocked or coming up. It is still never recommended: being late is a fact, not a priority. A late trading task therefore shows in both cards.
- **Long lists scroll inside their card** when cards stand side by side, so one card cannot stretch the others.
- **The area ring still counts open tasks,** because PAIOS has no data for "on track".
- **Tests:** three new ones, for which tasks are coming up, for a failed request and for trading among the late and blocked tasks. The test of requests on load now expects three.
- **Result:** at 1536 by 1024 the cards and the bar are within 1 px of the reference when the dashboard is empty. Three coming tasks make the cards about 26 px taller.

**Stage 11, other widths, pages and final check (done)**
- **Objective:** nothing is cut off between phone and desktop, and the other pages match the dashboard.
- **Files:** `components/{Tick,Form}.tsx`, `features/assistant/AssistantPanel.tsx`, `features/dashboard/{PlanCard,AttentionPanel}.tsx`, `features/day/PlanView.tsx`, `features/tasks/TaskFilters.tsx`, `features/projects/ProjectsPage.tsx`.
- **Tablet:** a smaller greeting and orb, task filters two per row, and a taller plan list, so nothing is cut off at 768 px.
- **Forms are the same glass cards** as everything else. Their fields and inner lists stay solid.
- **One round tick everywhere** (`Tick.tsx`): a checkbox on the dashboard and for outcomes, and a button on Planning, which keeps its "Complete" and "Reopen" names.
- **Other pages keep the narrow column,** because text and forms are easier to read in it.
- **Tests:** none new for the styling. The final review led to ten new ones, for retries, the change of date, quick ticks and undoing a tick. All existing ones pass unedited.
- **Result:** no sideways scrolling on any page from 375 to 1920 px. The lowest text contrast, measured from the pixels behind the text, is 5:1. Details are in [review-code.md](review-code.md).

## Checks

From `frontend/`:

```sh
npm test
npm run build
npm run lint
```

jsdom cannot judge layout, contrast or blur, so each stage also needs the browser check.

**Accessibility targets:** 4.5:1 text contrast, visible keyboard focus, and meaning never carried by colour alone.

## Risks

- **Legibility:** glass and glow can weaken contrast. Panels stay mostly opaque and glow is only decoration. Contrast is measured again once the background light is added.
- **Regressions:** styling changes and structural changes are kept in separate stages, so each is easy to review.
- **Overpromising:** the interface looks like JARVIS before the AI exists, so all assistant wording states what works today.
