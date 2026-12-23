# PAIOS: MVP Technical Specification

## Context
PAIOS is a single-user productivity app that tracks projects and tasks, supports daily planning and reviews, and will produce an AI daily briefing that respects a fixed priority hierarchy. M0 to M4 are built, and so is M4.5, a visual redesign that awaits its final review. The order of milestones changed after M2: daily planning and reviews became M3.

**Current state:** M0 to M4 are merged into `main`. M4.5 is on `m4.5-development-visual`: all stages are built, and stage 6 (the remaining pages and documentation) awaits review. The project runs on Java 25 with the Maven 3.10.2 wrapper, Node 24 and PostgreSQL 18, which runs locally with a `paios` database for the app and `paios_test` for tests (`scripts/setup-db.sh` creates both). `psql` is not on the PATH, so the setup script finds PostgreSQL's own copy. Docker is not used.

## 1. Requirements analysis

**The core idea:** the value is not CRUD or the AI call. It is that recommendations reliably follow your priorities.

| Rank | Area | How it is treated |
|---|---|---|
| 1 | Software Engineering (first developer job) | Always takes the top focus slot when it has open work |
| 2 | Premium Website Business | Gets a reserved slot |
| 3 | RestOS | Discovery and validation work, fills spare capacity |
| – | Trading | Never competes for focus. Listed separately as commitments, and labelled among the tasks that need attention |

An "area" is a project's `category`.

**Key decision: code decides the order, Claude explains it.** A prompt saying "respect this hierarchy" is a request, not a guarantee, and you cannot unit-test it. So Java picks the focus items, and Claude writes the reasoning, next actions and risks. Claude may flag that it disagrees with the order, but cannot change it. The trade-off is a less free-form AI, in exchange for predictable, testable behaviour and a dashboard that still works when the API is down.

**Focus policy (3 slots, built in M4)**
- Candidates: `TODO` or `IN_PROGRESS` tasks in `ACTIVE` projects, excluding Trading.
- Sort order within an area: overdue or due on the chosen date, project priority, task priority, in progress before to do, due date, id.
- Slot 1: best task from the highest-ranked area with work (normally Software Engineering).
- Slot 2: an overdue or due task from an area below slot 1's, otherwise the next task of slot 1's area.
- Slot 3: best remaining Website Business task, so the secondary priority is not starved.
- Any slot that cannot be filled falls through to the next candidate by area rank.

## 2. Architecture

```
React SPA (Vite dev proxy /api)
        | REST/JSON
Spring Boot modular monolith (bound to 127.0.0.1)
  project | task | planning | dashboard | priority | briefing
        |                                  |
   PostgreSQL                      AiClient -> Claude API
```

- Each module has controller, service and repository. Modules call each other through services, never another module's repository.
- `planning` uses `task` through its service. `task` does not know about planning: deleting a task publishes an event that `planning` handles in the same transaction. In the same way, deleting a project publishes an event that `task` refuses while the project has tasks.
- `priority` is plain Java with no Spring or database code, so it is quick to test exhaustively.
- `AiClient` is the one interface I add on purpose: tests substitute a fake and never spend money.
- A `Clock` bean and a configured timezone define "today", so date logic is testable.

| Decision | Why | Not chosen |
|---|---|---|
| Spring Boot 4.2, Java 25 | Current release, matches your JDK | Boot 3.x |
| Flyway (addition to your stack) | Versioned, reviewable schema | Hibernate `ddl-auto` |
| Package by feature | A change stays in one folder | Top-level `controllers/`, `services/` |
| Official `anthropic-java` SDK | Typed structured outputs, retries | Hand-written HTTP |
| Real PostgreSQL in tests (`paios_test` database) | Same behaviour as the app | H2 (differs), Testcontainers (needs Docker) |
| No TanStack Query or React Router yet | The URL hash and two small hooks are enough for five pages | Redux |
| Dark theme from named colour tokens, inline SVG for the orb and the area ring | One look to check, sharp at any size, no new packages. Reasons in [jarvis.md](jarvis.md) | Light/dark switch, component, animation or chart library |
| No login, localhost only | One user, one machine | Spring Security (required before any deployment) |

### AI integration
- **Model:** `claude-opus-5-5`, effort `medium`, both configurable by environment variable.
- **Cost estimate** (about 4k input and 3k output tokens per briefing, to be measured):

| Model | $/1M in / out | Per briefing | 30 briefings |
|---|---|---|---|
| Opus 5.5 (recommended) | 4 / 20 | ~$0.08 | ~$2.30 |
| Sonnet 5.5 | 2 / 10 | ~$0.04 | ~$1.15 |
| Haiku 5.5 | 0.10 / 0.50 | <$0.01 | ~$0.06 |

- **Structured output:** the SDK derives a JSON schema from a Java record:
  `BriefingContent { summary, focus[{taskId, reason, nextAction}], risks[], concerns[] }`
- **Validation after the call:** focus task ids must match the ones Java chose, in the same order. Refusals, truncation and invalid output are errors and are not saved.
- **Refusal fallback:** enable the API's server-side fallback. I will verify it works together with structured output in M5.
- **Limits:** explicit timeout, one retry, maximum 5 generations a day.
- **No** chat, streaming, tool use or agents in the MVP.
- API usage is billed through a Claude Console account, separate from a claude.ai subscription.

## 3. MVP scope

**In:** project and task CRUD, statuses and priorities, due dates, daily plans and reviews with history, dashboard, focus policy, daily briefing with history.

**"AI Chief of Staff" in the MVP means the daily briefing.** No chat. The dashboard already has an assistant panel, but it only greets you, shows whether the backend is reachable and says that the briefing is not available yet. Its command input is disabled.

**Out:** authentication, deployment, goals module, recurring tasks, calendar and email integration, notifications, scheduled generation, analytics beyond planned-task completion, trading data or advice.

Without recurring tasks, trading commitments are entered as dated tasks. Recurrence is the first thing I would add after the MVP.

## 4. Database schema

```
projects
  id            bigint identity PK
  name          varchar(120) not null
  category      varchar(30)  not null  -- SOFTWARE_ENGINEERING | WEBSITE_BUSINESS | RESTOS | TRADING
  status        varchar(20)  not null  -- PLANNED | ACTIVE | ON_HOLD | COMPLETED | ARCHIVED
  priority      varchar(10)  not null  -- HIGH | MEDIUM | LOW
  objective     varchar(2000)
  created_at, updated_at  timestamptz not null

tasks
  id            bigint identity PK
  project_id    bigint not null FK -> projects ON DELETE RESTRICT
  title         varchar(200) not null
  description   varchar(2000)
  status        varchar(20)  not null  -- TODO | IN_PROGRESS | BLOCKED | DONE
  priority      varchar(10)  not null
  due_date      date
  completed_at  timestamptz
  created_at, updated_at  timestamptz not null
  index (project_id), index (status, due_date)

daily_records                       -- one per date: plan and review
  record_date   date PK
  outcome_1..3  varchar(200), each with outcome_n_achieved boolean
  accomplishments, blockers, lessons, unfinished_work, reflections  varchar(4000)
  created_at, updated_at  timestamptz not null

planned_tasks
  id            bigint identity PK
  record_date   date not null FK -> daily_records ON DELETE CASCADE
  task_id       bigint FK -> tasks ON DELETE SET NULL
  position      int not null
  removed_title, removed_completed_at  -- kept when the task is deleted
  unique (record_date, task_id)

daily_briefings                     -- planned for M5, not created yet
  id             bigint identity PK
  briefing_date  date not null (indexed)
  content        jsonb not null
  input_snapshot jsonb not null   -- exactly what was sent, for debugging
  model          varchar(60) not null
  input_tokens, output_tokens  int not null
  created_at     timestamptz not null
```

- Area rank lives in code, not the database: there are four fixed areas and the hierarchy is a business rule.
- Enums are stored as strings with `CHECK` constraints, so reordering a Java enum cannot corrupt data.

## 5. REST API

| Method | Path | Purpose |
|---|---|---|
| GET, POST | `/api/projects` | List (`?status=`, archived hidden by default), create |
| GET, PUT, DELETE | `/api/projects/{id}` | Read, replace, delete (409 while it has tasks) |
| PUT | `/api/projects/{id}/archive` | Archive |
| GET, POST | `/api/tasks` | List (`?projectId=&status=&priority=&sort=`, open tasks by default), create |
| GET, PUT, DELETE | `/api/tasks/{id}` | Read, replace, delete |
| PATCH | `/api/tasks/{id}/status` | Quick status change |
| GET | `/api/days/today`, `/api/days/{date}` | A day's plan and review |
| PUT | `/api/days/{date}/plan` | Replace the plan (today or later) |
| PUT | `/api/days/{date}/review` | Replace the review (today or earlier) |
| PUT | `/api/days/{date}/outcomes/{1-3}` | Tick an outcome |
| GET | `/api/days?from=&to=` | History summaries, at most 366 days |
| POST | `/api/days/{date}/tasks` | Add one task to a plan (today or later) |
| GET | `/api/dashboard` | Focus items with reasons, today's progress, needs attention, trading commitments, counts by area |
| GET | `/api/focus?date=` | Focus items for today or a later day |
| POST | `/api/briefings` | Generate today's briefing |
| GET | `/api/briefings/latest` | Latest briefing |
| GET | `/api/briefings` | History (paged) |

Task rules:
- Every task belongs to a project and has its own priority.
- Finished tasks are marked `DONE`, which hides them from the default list. There is no task archive; delete is for mistakes.
- A task is overdue when it is not `DONE` and was due before today.
- Archiving a project keeps its tasks and hides them from the default list. No task can be added or moved into it.
- Only a project with no tasks, finished ones included, can be deleted. Archive is for projects that are over; delete is for mistakes.

Planning rules:
- Only open tasks of projects that are not archived can be added to a plan. What is already on a plan stays.
- Past plans cannot be changed. Future days cannot be reviewed.
- A task counts as completed for a day if it was completed on or before that day.
- A period's rate is total completed over total planned on finished days. Nothing planned shows as a dash.
- Deleting a task keeps its row if it was completed or on a past day; otherwise it leaves the plan.
- Review text stays local. M5 must not send it to the AI unless you agree.

Errors use RFC 9457 `ProblemDetail` from one `@RestControllerAdvice`: 400 validation, 404, 409 conflict, 429 daily cap, 502 AI failure, 503 AI not configured.

## 6. Folder structure

```
paios/
  README.md  .gitignore  .env.example
  docs/           # spec.md, spec_diagram.md, jarvis.md (visual design), review-code.md
  backend/
    pom.xml
    src/main/java/dev/paios/
      PaiosApplication.java
      common/      # errors, clock, config
      project/     # Controller, Service, Repository, entity, dto/
      task/
      planning/    # daily plans, reviews, history
      priority/    # FocusPolicy, SlotRule
      dashboard/
      briefing/    # + ai/ (AiClient, ClaudeAiClient, PromptBuilder)
    src/main/resources/  application.yml, db/migration/
    src/test/java/dev/paios/
  frontend/
    src/
      api/          # typed client and DTO types
      shell/        # layout, navigation, backend status
      features/     # assistant/ dashboard/ day/ history/ projects/ tasks/, later briefing/
      components/   # shared UI and styles
      hooks/        # loading, saving, URL hash, backend status
```

## 7. Security and integration risks

| Risk | Mitigation |
|---|---|
| API key leaks | Environment variable, backend only, `.env` ignored from the first commit |
| Personal or client data sent to Anthropic | Send only the fields needed. Keep client secrets and trading figures out of task text |
| Personal data in a public portfolio repo | No real data in seeds, fixtures or commits |
| Unauthenticated API reached by another device or website | Bind to 127.0.0.1, no CORS, check `Host` header, JSON-only writes |
| Prompt injection through task text | Pass tasks as delimited data, no tools, code owns the ordering, render as plain text |
| Runaway cost | Daily cap, `max_tokens`, no automatic generation, token counts stored |
| API outage, rate limit or refusal | Clear error, dashboard and focus list keep working |
| Slow generation | Timeout and loading state, no database transaction held during the call |
| Spring Boot 4 uses Jackson 3, the SDK uses Jackson 2 | Keep AI records separate from web DTOs, test serialisation early |
| Database not ready | Resolve in M0 before anything else |

## 8. Milestones

| # | Deliverable | Done when | Hours |
|---|---|---|---|
| M0 | Both skeletons, database, Flyway, error handling | App starts, health check and one test pass | 2-3 |
| M1 | Projects, backend and UI | Create and edit a project in the browser | 3-4 |
| M2 | Tasks, backend and UI | Manage tasks and change status | 3-4 |
| M3 | Daily planning and reviews | Plan, execute, review a day and see history | 6-8 |
| M4 | Focus policy and dashboard | Policy tests cover each rule, focus can be added to a day's plan | 5-7 |
| M4.5 | Visual redesign, frontend only ([jarvis.md](jarvis.md)) | Every page shares the new look, all M0 to M4 features still work, nothing claims an AI ability that does not exist | Not estimated |
| M5 | AI briefing | A real briefing is generated, saved and shown | 4-5 |
| M6 | Hardening | Error states, README, test gaps closed | 3-4 |

The hours are estimates of total milestone effort, not development time alone and not tracked actuals: design, coding, tests, documentation and your review of each milestone. M0 to M6 add up to **26-35 focused hours**. M4.5 was added after M4 and is not in that total.

Tests are written inside each milestone: JUnit and Mockito for services and policy, Spring Boot integration tests for the API, Vitest with React Testing Library for key components.

## 9. Effort and priorities

**Total milestone effort: 26-35 focused hours for M0 to M6**, as estimated in section 8. It includes review, not only development. The first plan assumed two days (18-22 hours); daily planning and reviews was added after M2, so the two-day target no longer applies.

- **Built:** M0 to M4 (19-26 of the estimated hours).
- **Awaiting review:** M4.5 (not in the estimate).
- **Remaining:** M5 and M6 (7-9 of the estimated hours).
- **Not in scope:** deployment, authentication, broad frontend coverage.
- **Cut first:** briefing history screen, filters, frontend tests beyond the main pages.

Time spent reviewing each milestone so you can explain it in interviews is part of that estimate. It serves your main priority.

## Verification (after implementation)
- `cd backend && ./mvnw verify`
- `cd frontend && npm test && npm run build && npm run lint`
- Manual run: create one project per area with overdue and future tasks, check the dashboard order against the focus policy, generate a briefing, then unset the API key and confirm the dashboard still works.

## Decisions for you
Approving the plan accepts these defaults. Tell me any you want changed.
1. The three-slot focus policy in section 1.
2. Local only, no login.
3. Opus 5.5 for briefings.
4. 26-35 focused hours of total milestone effort for M0 to M6.

You will also need PostgreSQL running and Claude API access (`ant auth login` or `ANTHROPIC_API_KEY`) before M5. Do not paste a key into chat.

On approval, the first step is saving this spec to `docs/spec.md`, then M0 only, followed by a review with you.
