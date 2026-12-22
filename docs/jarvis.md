# PAIOS M4.5: Visual Identity

The design decisions and stages for turning the PAIOS frontend into a personal command center. Work happens on the `m4.5-development-visual` branch, one stage at a time, with a review after each.

**Direction:** JARVIS + premium modern SaaS. Deep navy background, cyan and electric purple light, glass cards, a holographic orb and subtle motion. Futuristic, but still a professional tool.

## Status

| Stage | Deliverable | Status |
|---|---|---|
| 0 | Branch up to date with `main` | Done |
| 1 | Design tokens and dark theme | Done |
| 2 | Shell and navigation | Done |
| 3 | Dashboard widgets | Built, awaiting review |
| 4 | Orb and assistant status | Planned |
| 5 | Command bar (visual only) | Planned |
| 6 | Remaining pages, accessibility, documentation | Planned |

## Ground rules

1. All M0 to M4 features keep working, including project deletion.
2. The Java focus policy decides what matters. The frontend shows its picks, order and reasons, and never recalculates them.
3. The interface never claims an AI ability that does not exist. The AI briefing arrives in M5.
4. API calls go through `src/api/`, as today.
5. No backend or database changes, and no new packages.
6. Existing tests pass. Roles, accessible names and wording stay the same unless a stage says otherwise.

## Design decisions

### Theme
- **Dark only.** A light/dark switch would double the visual checking for a single-user app.
- **Colours are named by purpose, not by hue.** Components ask for `danger`, not "red", so the look is tuned in one place: `@theme` in `src/index.css`.

| Token | Value | Use |
|---|---|---|
| `canvas` | `#070b18` | Page background, inputs |
| `surface` | `#0f172b` | Cards and forms |
| `raised` | `#1a2540` | Hover, neutral badges, bar tracks |
| `line` | `#2a3654` | Separators and card borders |
| `control` | `#65749a` | Borders of buttons and inputs |
| `ink` | `#e8edf8` | Main text |
| `muted` | `#a3afc7` | Secondary text |
| `accent` | `#38d9f5` | Primary buttons, focus ring, progress |
| `on-accent` | `#04121a` | Text on `accent` |
| `glow` | `#a78bfa` | Purple light only |
| `danger` | `#ff8f9c` | Errors, overdue, delete |
| `warning` | `#ffc861` | Due today, blocked |
| `success` | `#5ee6a8` | Done, saved |

- **Two border colours.** `line` only separates. `control` is brighter, at least 3:1 against its background, because things you can use must be easy to find.
- **Purple is only light.** On its own tint it reaches 4.4:1, too little for badge text.
- **Background light** (`ambient` in `index.css`) is 18% purple at the top right and 14% cyan at the bottom left. At a calculated 25%, button borders on the page fell below 3:1.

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
- The orb is decoration and hidden from screen readers. The state is always written as text beside it.

### Assistant status
- It shows only what is true: checking, online or unreachable, from the existing health check. Beside it: "AI briefing: not available yet".
- There are no "thinking" or "listening" states until M5 provides them.
- The health check runs on load and again when the window regains focus, so it does not go stale in an open tab.

### Command bar
- A visibly disabled input labelled "Commands are not available yet", with working shortcuts to existing pages beside it. It must not look as if it understands language.

### Navigation and layout
- **One `<nav>`, styled two ways:** a sidebar on desktop and a bottom bar on phones. Two menus would duplicate links for screen readers and break tests.
- **The URL hash stays the router.** An ordinary `#main` skip link would open the dashboard, so skipping to the content uses a button that moves focus.
- **The phone header has no glass.** A blurred parent would trap the fixed bottom bar inside it.
- Choosing a page in the menu scrolls to the top, because the menu now stays in view while scrolling. The browser's Back button is left alone.
- The five menu icons are small inline drawings, so no icon package is needed.
- The dashboard is a wide grid. Every other page keeps a readable width.
- **Two independent columns,** not rows of cards, so a short panel leaves no gap beside a tall one. The left holds what to act on (focus, attention), the right the overview (plan, trading, areas). On phones and tablets they stack in that order, so overdue work comes before plan progress.
- **The first focus pick is highlighted** because the server put it first. The number says the same without colour.

### Data and state
- The dashboard still makes one request on load. Widgets receive props and do not fetch.
- No global store, router, component library, animation library, icon package or theme provider.

## Target structure

```
src/
  shell/        AppShell, Navigation, SystemStatus
  features/
    assistant/  Orb, CommandBar (M5's briefing can join it)
    dashboard/  DashboardPage + FocusPanel, PlanCard, AttentionPanel, TradingPanel, AreaPanel
    day/ history/ projects/ tasks/
  components/   Badge, Form, LoadError, ProgressBar, styles.ts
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

### Stage 3: Dashboard widgets (built, awaiting review)
- **Objective:** a command-center grid with the focus picks most prominent.
- **Files:** `src/features/dashboard/*`, `AppShell.tsx` (page width), `HistoryPage.tsx` (shared progress bar).
- **Created:** `FocusPanel`, `PlanCard`, `AttentionPanel`, `TradingPanel` and `AreaPanel`, with `Panel` and `TaskRows` shared between them, and `ProgressBar` in `components/`. `DashboardPage` keeps loading, errors and the add action.
- **Tests:** one new test for plan progress; existing dashboard tests pass unedited, including the one that allows a single request on load.
- **Result:** checked in the browser at 375, 768, 1024 and 1440 px, with no sideways scrolling. `reasons.ts` and the API calls are unchanged, so order, reasons and counts are still the server's.

### Stage 4: Orb and assistant status
- **Objective:** the visual centrepiece, showing real system state.
- **Files:** `src/features/assistant/Orb.tsx` and its test, `DashboardPage.tsx`, animations in `index.css`.
- **Create:** `Orb`; reuse `SystemStatus`.
- **Tests:** correct text for checking, online and unreachable; the orb is hidden from screen readers.
- **Accept when:** it is still with reduced motion on, scrolling stays smooth, and nothing implies working AI.

### Stage 5: Command bar (visual only)
- **Objective:** prepare the place where commands will live, honestly labelled.
- **Files:** `src/features/assistant/CommandBar.tsx` and its test, `DashboardPage.tsx`.
- **Create:** `CommandBar`.
- **Tests:** the input is disabled, its explanation is linked to it, shortcuts go to real pages, and no request is sent.
- **Accept when:** a new user can tell it does not work yet.

### Stage 6: Remaining pages, accessibility and documentation
- **Objective:** Today, History, Projects and Tasks feel like one product.
- **Files:** `src/features/{day,history,projects,tasks}/*`, `README.md`, `docs/spec.md`, `docs/spec_diagram.md`, `CLAUDE.md`.
- **Change:** styling only, no logic.
- **Tests:** the full suite, including midnight recovery, unedited.
- **Accept when:** you can plan, complete, review and delete in the browser by mouse and by keyboard. The spec lists M4.5 and no longer calls polished design out of scope.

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
