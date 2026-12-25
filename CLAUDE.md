# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

PAIOS is a single-user, localhost-only productivity app: projects, tasks, daily plans and reviews, and a dashboard that recommends what to work on. `docs/spec.md` is the source of truth for design, rules and milestones; `docs/spec_diagram.md` is its visual companion and loses any disagreement. `README.md` documents the user-facing behaviour and API. M0 to M6 are built. M5 is the AI briefing and M6 is hardening. M4.5 was a frontend-only visual redesign: `docs/jarvis.md` holds its stages and design decisions, `docs/review-code.md` its reviews.

## Working style

Work on one milestone of `docs/spec.md` at a time. Explain the engineering decisions and get approval before implementing, then stop for review when the milestone is done. Each milestone also updates the spec, its diagrams and the README.

## Commands

Backend (Java 25). Run from `backend/`, because the app reads `../.env` relative to the working directory:

```sh
./mvnw spring-boot:run                              # http://127.0.0.1:8080
./mvnw verify                                       # all tests
./mvnw test -Dtest=FocusPolicyTest                  # one class
./mvnw test -Dtest='PlanningServiceTest#methodName' # one test
```

Frontend (Node 22.12+). Run from `frontend/`:

```sh
npm run dev                                         # http://localhost:5173, proxies /api and /actuator
npm test                                            # all tests, once
npx vitest run src/features/day/PlanEditor.test.tsx # one file; add -t 'name' for one test
npm run build                                       # includes the type check
npm run lint                                        # oxlint
```

First-time setup is in the README. `*ApiTests`, `*RepositoryTests` and `ApplicationTests` need local PostgreSQL with the `paios_test` database. `*Test` classes are plain unit tests and need no database. A logged stack trace saying "Unhandled error" during a passing backend run is expected: `GlobalExceptionHandlerTest` provokes it.

`.github/workflows/checks.yml` runs the same checks on every push. `scripts/` holds the database setup, backup and restore. Backups contain personal data, so they stay outside the repository. Test these scripts on a throwaway PostgreSQL, never on `paios`.

## Backend architecture

A Spring Boot modular monolith, packaged by feature under `dev.paios`.

- **Module boundaries:** a module calls another only through its service, never its repository. Entities and repositories are package-private, services return DTO records, and entities refer to other modules by id rather than by JPA association.
- **Dependency direction:** `task` → `project`, `planning` → `task`, `dashboard` → all of them plus `priority`, and `briefing` → `dashboard`. `task` must not know about `planning`: deleting a task publishes `TaskDeleted`, which `PlanningService` handles in the same transaction to preserve history. Likewise `project` publishes `ProjectDeleted`, and `TaskService` throws to refuse it while the project has tasks.
- **`FocusPolicy`** (`priority/`) is plain Java with no Spring, database or clock. It picks up to three tasks using ordered rules, not a score, and each pick carries the `SlotRule` that explains it. The area ranking lives in code, not in the database. Trading tasks are never recommended.
- **Code decides the order; AI only explains it.** In M5, the AI must return the focus tasks Java chose, in the same order, or the response is rejected. The dashboard must keep working without the AI. Review text must not be sent to the AI unless the user agrees.
- **AI provider:** everything goes through `AiClient` in `briefing/ai/`. It is Anthropic, with Claude Opus 5.6, through the official `anthropic-java` package. Only `AnthropicAiClient` may know that package, whose own retries stay off because `BriefingService` decides about a second try. That package brings Jackson 2 along: our code still uses Jackson 3 only. Tests must never reach a provider: the test profile blanks the key and uses `FakeAiClient`. The only exception is `AnthropicLiveCheck`, which costs money and runs when asked for by name, with made-up tasks.
- **Briefing:** `BriefingService` is deliberately not transactional, because an answer can take minutes. `ContextBuilder` copies what the AI may see field by field: no descriptions, outcomes, reviews or Trading. Raise `PromptBuilder.VERSION` when the instructions or schema change. `BriefingContext` and `BriefingContent` are stored as JSON, so add fields rather than renaming them. `POST /api/briefings` must keep insisting on JSON, which is what stops other websites from triggering it.
- **Time:** always use the injected `Clock`, which carries `PAIOS_TIMEZONE`. "Today" is the server's date, so the frontend uses the `today` value the API returns. Timestamps are truncated to microseconds to match PostgreSQL.
- **Schema:** Flyway owns it (`db/migration/V*.sql`) and Hibernate only validates. Enums are strings with `CHECK` constraints, so a new enum value also needs a migration.
- **Errors:** everything becomes a `ProblemDetail` in `GlobalExceptionHandler`. Throw `InvalidFieldException` (400, with a field name), `ResourceNotFoundException` (404) `ConflictException` (409), `LimitReachedException` (429), `ExternalServiceException` (502) or `NotConfiguredException` (503). The `errors` map of field to message feeds the frontend's form errors. An unreachable database becomes a 503 after 5 seconds, before the frontend gives up.
- **Security:** there is no login. Protection comes from binding to 127.0.0.1, `HostHeaderFilter` and having no CORS configuration, so do not loosen any of them.
- Spring Boot 4 uses Jackson 3 (`tools.jackson.*`), not `com.fasterxml.jackson.databind`.

Planning rules that span several files: past plans are read-only but past reviews are not; future days cannot be reviewed; tasks already on a plan stay valid whatever happens to them, and only newly added ones are checked; a task counts for a day only if it was completed on or before that day.

## Frontend architecture

React 19, TypeScript and Tailwind 4, deliberately without a router or a data-fetching library.

- **Routing** is the URL hash: `routes.ts` parses it and `App.tsx` renders the page. `DayPage` is keyed by the hash so that a draft for one date cannot leak into another.
- **Data:** `api/*.ts` holds typed calls built on `request()` in `api/client.ts`, which throws `ApiError` with `fieldErrors` and gives up after 30 seconds (4 minutes for a briefing). Components use `useLoad` (wrap the loader in `useCallback`; it ignores stale replies) and `useSave` for form submission.
- **Layout:** `shell/` holds the sidebar (a bottom bar on phones) and the backend status. `App` calls `useBackendStatus` and `useToday` once and passes them down. `LoadError` repeats both on "Try again", through `RecheckContext`. On the dashboard, `App` owns the grid and `DashboardPage` returns grid cells, so the assistant panel still works when the dashboard cannot load. `DashboardPage` makes the dashboard's three requests (the dashboard, today's plan for the checklist, and the open tasks for what is coming up); its panels take props.
- **Styling:** dark only. Use the purpose-named colour tokens in `index.css` (`danger`, `muted`), never raw colours, and the shared classes in `components/styles.ts` (`TITLE`, `CARD`, `LIST`, `MESSAGE`, and `INNER_LIST` inside forms). `line` only separates; `control` outlines things you can use. Do not nest `glass`, and do not put it on the phone header, where it would trap the fixed menu. Use `motion-safe:` for animation. jsdom cannot judge layout or contrast, so check visual changes in a browser at phone and desktop widths.
- **Honest assistant:** `features/assistant/` must not claim an AI ability that does not exist. The command input stays disabled until commands are built. The orb "thinks" only while a briefing is being generated.
- **Briefing:** `App` calls `useBriefing` once, so generating survives a change of page. `BriefingControl` sits in the assistant panel and `BriefingCard` on the dashboard, only once a briefing exists. Nothing is sent without a click. The button's tooltip names what is sent and to whom, so change it together with the provider, the model or `BriefingContext`. Show AI text as plain text only.
- **Unsaved work:** a form calls `useUnsaved(values)` from `unsaved.ts`, and calls the returned `done` before anything that changes the hash. `useHash` and closing the tab then ask first. Anything that replaces an open form must check `mayLeave()`. `DayPage` stays on screen when a reload fails, because it holds forms.
- **Crashes:** `ErrorBoundary` is around the page in `App`, so the menu survives, and around `App` in `main.tsx`.
- **Midnight handling:** a plan draft refused with 409 after the date changes can be moved to the new day without overwriting that day's plan, and a review keeps the date it was written for. See `features/day/` and `Midnight.test.tsx` before changing the day page.
- **Tests** render pages against `stubApi` (`test/projects.ts`), which maps keys such as `'GET /api/days/today'` to responses. Sample data builders are in `src/test/`.
- Relative imports include the `.ts` or `.tsx` extension.
