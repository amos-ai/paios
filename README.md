# PAIOS: Personal AI Operating System

A single-user productivity and decision-support app. Design and milestones: [docs/spec.md](docs/spec.md).

**Status:** M1 (project management). Create, edit, archive and restore projects at http://localhost:5173.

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

## Test
```sh
cd backend && ./mvnw verify            # needs PostgreSQL and the paios_test database
cd frontend && npm test && npm run build && npm run lint
```
