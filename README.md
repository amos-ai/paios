# PAIOS: Personal AI Operating System

A single-user productivity and decision-support app. Design and milestones: [docs/spec.md](docs/spec.md).

**Status:** M3 (projects, tasks, daily planning and reviews). Use it at http://localhost:5173.

## Requirements
Java 25, Node 22.12 or newer, PostgreSQL 18.

## One-time setup
```sh
cp .env.example .env      # then set DB_PASSWORD to a new password of your choice
bash scripts/setup-db.sh  # asks for your PostgreSQL "postgres" password
cd frontend && npm install
```

## Run
```sh
cd backend && ./mvnw spring-boot:run   # http://127.0.0.1:8080
cd frontend && npm run dev             # http://localhost:5173
```
Start the backend from the `backend` folder: it reads `../.env`.

## Projects API
| Method and path | Purpose |
|---|---|
| `GET /api/projects?status=` | List. Without `status`, archived projects are left out |
| `POST /api/projects` | Create |
| `GET /api/projects/{id}` | Read |
| `PUT /api/projects/{id}` | Replace, also how an archived project is restored |
| `PUT /api/projects/{id}/archive` | Archive |

Body: `name`, `category`, `priority`, `status` (required) and `objective` (optional).

## Tasks API
| Method and path | Purpose |
|---|---|
| `GET /api/tasks?projectId=&status=&priority=&sort=` | List. `status` can repeat; without it, open tasks only |
| `POST /api/tasks` | Create |
| `GET /api/tasks/{id}` | Read |
| `PUT /api/tasks/{id}` | Replace |
| `PATCH /api/tasks/{id}/status` | Change status: `{"status":"DONE"}` |
| `DELETE /api/tasks/{id}` | Delete |

Body: `projectId`, `title`, `priority`, `status` (required), `description` and `dueDate` (optional).
`sort` is `DUE_DATE` (default), `PRIORITY`, `NEWEST`, `TITLE` or `COMPLETED`.
Without `projectId`, tasks of archived projects are left out.

## Daily planning
The app opens on **Today**.

1. **Edit plan:** write up to three outcomes (the results you want, in your own words), pick tasks from your task list, order them, and save.
2. **During the day:** complete tasks and tick outcomes.
3. **Review:** record accomplishments, blockers, lessons, unfinished work and reflections.
4. **Plan tomorrow:** opens tomorrow with today's unfinished tasks filled in. Nothing is saved until you save.
5. **History:** past days and completion over the last 7 and 30 days.

Rules:
- Past plans are read-only. Past reviews can still be written or changed. Future days cannot be reviewed.
- A task counts for a day if it was completed on or before that day.
- The percentages are total done over total planned on finished days, so today is not included.
- Deleting a task keeps it in history if it was completed or planned for a past day.
- "Today" is the server's date in `PAIOS_TIMEZONE`.

Known limitations: leaving a page discards an unsaved plan or review. A plan editor left open past midnight is refused on save and does not reload by itself.

Reviews are personal: they are stored in your local database and are not sent anywhere. There is no login, so keep the app on localhost.

## Planning API
| Method and path | Purpose |
|---|---|
| `GET /api/days/today` | Today's plan and review |
| `GET /api/days/{date}` | One day, empty if nothing is saved |
| `PUT /api/days/{date}/plan` | Replace the plan: `{"outcomes":["…"],"taskIds":[1,2]}`. Today or later |
| `PUT /api/days/{date}/review` | Replace the review: `accomplishments`, `blockers`, `lessons`, `unfinishedWork`, `reflections`. Today or earlier |
| `PUT /api/days/{date}/outcomes/{1-3}` | Tick an outcome: `{"achieved":true}` |
| `GET /api/days?from=&to=` | Summaries, newest first. Default: the last 30 days. At most 366 |

At most three outcomes of 200 characters and 50 tasks a day. Review fields hold 4000 characters.

## Test
```sh
cd backend && ./mvnw verify            # needs PostgreSQL and the paios_test database
cd frontend && npm test && npm run build && npm run lint
```
