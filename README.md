# PAIOS: Personal AI Operating System

A single-user productivity and decision-support app. Design and milestones: [docs/spec.md](docs/spec.md).

**Status:** M6 (projects, tasks, daily planning and reviews, focus, dashboard and an AI daily briefing, in the dark design described in [docs/jarvis.md](docs/jarvis.md)). Use it at http://localhost:5173.

## Requirements
Java 25, Node 22.12 or newer, PostgreSQL 18. Use Chrome: other browsers were not tested.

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
| `DELETE /api/projects/{id}` | Delete. Refused with 409 while the project has tasks, finished ones included |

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

## Dashboard and focus
The app opens on the **Dashboard**: up to three recommended tasks with the reason for each, today's progress, what is overdue, blocked or coming up, trading commitments and open tasks by area. **Add to today's plan** adds one recommendation; nothing changes unless you click. **Today's plan** lists the planned tasks, and you can tick them off there.

The assistant panel greets you and shows whether the backend is reachable. Its button generates the [AI briefing](#ai-briefing), which is the only thing the AI does: the command box is still disabled. The shortcuts at the bottom are ordinary links.

**What can be recommended:** tasks that are to do or in progress, in an **active** project outside Trading.

**Three slots**
1. The best task of the highest area with work: Software Engineering, then Website Business, then RestOS.
2. An overdue or due task from a lower area, otherwise the next task of the first slot's area.
3. The best remaining Website Business task.

A slot with no match takes the next task by area order.

**Order inside an area:** overdue or due, project priority, task priority, in progress, earlier due date, oldest entry.

The same picks appear as suggestions when you edit a plan, judged on the day you are planning.

## AI briefing
**Generate briefing** asks an AI to explain today's focus: a summary, a reason and a next step for each task, risks, and doubts about the order. **PAIOS chooses the tasks and their order.** An answer that changes either is rejected. The AI cannot change anything, and it can be wrong.

**Setup:** put an [Anthropic](https://platform.claude.com) API key in `.env` as `ANTHROPIC_API_KEY` and restart the backend. Without one, everything else works. Never commit or share the key.

**What leaves your computer:** nothing until you click. Then the titles, project names, areas, priorities, statuses and dates of your focus, urgent and blocked tasks, whether a focus task is in today's plan and why it was chosen, and plan and area counts go to Anthropic. Never sent: descriptions, project objectives, outcomes, reviews and anything about Trading.

**Cost and data:** Claude Opus 5.6 is a paid model, and a briefing usually costs a few cents. Set a monthly spending limit in the Claude Console. Anthropic keeps what is sent to this model for 30 days and does not train on it without your permission. Still, keep client and personal details out of task and project names.

**Limits:** five saved briefings a day, one at a time. It usually takes seconds, and about three minutes at worst. The latest briefing stays on the dashboard, where you can minimize it. It says when it is from an earlier day or your focus has changed since.

| Method and path | Purpose |
|---|---|
| `POST /api/briefings` | Generate. Send the JSON body `{}` |
| `GET /api/briefings/latest` | The latest briefing, whether the AI is set up, and how many are left today |
| `GET /api/briefings?from=&to=` | History, newest first. Default: the last 30 days. At most 366. No screen yet |

## Daily planning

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
- "Today" is the server's date in `PAIOS_TIMEZONE`, `Europe/Rome` unless set.

Past midnight: a plan left open for the day that ended is refused, and **Move my draft to today** carries it over without overwriting today's plan. A review is saved to the day you wrote it for.

Known limitation: leaving a page discards an unsaved plan or review.

Reviews are personal: they are stored in your local database and are not sent anywhere. There is no login, so keep the app on localhost.

## Planning API
| Method and path | Purpose |
|---|---|
| `GET /api/days/today` | Today's plan and review |
| `GET /api/days/{date}` | One day, empty if nothing is saved |
| `PUT /api/days/{date}/plan` | Replace the plan: `{"outcomes":["…"],"taskIds":[1,2]}`. Today or later |
| `POST /api/days/{date}/tasks` | Add one task at the end: `{"taskId":1}`. Today or later |
| `PUT /api/days/{date}/review` | Replace the review: `accomplishments`, `blockers`, `lessons`, `unfinishedWork`, `reflections`. Today or earlier |
| `PUT /api/days/{date}/outcomes/{1-3}` | Tick an outcome: `{"achieved":true}` |
| `GET /api/days?from=&to=` | Summaries, newest first. Default: the last 30 days. At most 366 |

At most three outcomes of 200 characters and 50 tasks a day. Review fields hold 4000 characters.

## Focus API
| Method and path | Purpose |
|---|---|
| `GET /api/dashboard` | Everything the dashboard shows |
| `GET /api/focus?date=` | The picks for today (default) or a later day |

## Backup and restore
| Command | Purpose |
|---|---|
| `scripts/backup-db.sh` | Save everything to one file in `~/PAIOS-backups`. The newest 30 are kept |
| `scripts/restore-db.sh <file>` | Replace everything with a backup. Stop the backend first. What was there is saved before |
| `scripts/schedule-backup.sh` | Back up once a day by itself, on macOS. `--remove` turns it off |

The files hold your reviews in readable form and are on the same disk as the database, so copy one to a safe place now and then. `PAIOS_BACKUP_DIR` chooses another folder: keep it outside the project, because the repository is public.

## Troubleshooting
| What you see | What to do |
|---|---|
| "Offline" or "Could not reach the server" | Start the backend, then return to the window |
| "The database cannot be reached" | Start PostgreSQL. The backend reconnects by itself |
| The backend stops with "password authentication failed" | `DB_PASSWORD` in `.env` differs from the one used with `setup-db.sh` |
| The backend stops with "Port 8080 was already in use" | Another copy is running. Stop it first |
| "AI briefing: not set up" | Set `ANTHROPIC_API_KEY` in `.env` and restart the backend |
| "The AI provider's request limit is reached" | Wait, and check the spending limit in the Claude Console |
| "The daily backup failed" | The reason is in `~/PAIOS-backups/daily.log`. After moving the project, run `schedule-backup.sh` again |

## Test
```sh
cd backend && ./mvnw verify            # needs PostgreSQL and the paios_test database
cd frontend && npm test && npm run build && npm run lint
```
GitHub runs the same checks on every push, with its own empty database and no AI key.
