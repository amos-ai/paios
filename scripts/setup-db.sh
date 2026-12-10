#!/usr/bin/env bash
# One-time database setup. Prompts for your PostgreSQL "postgres" password.
set -euo pipefail
cd "$(dirname "$0")/.."

[[ -f .env ]] || { echo "Create .env first: cp .env.example .env, then set DB_PASSWORD"; exit 1; }
DB_PASSWORD="$(grep '^DB_PASSWORD=' .env | cut -d= -f2-)"
[[ -n "$DB_PASSWORD" && "$DB_PASSWORD" != "change-me" ]] || { echo "Set DB_PASSWORD in .env"; exit 1; }
export DB_PASSWORD

PSQL="$(command -v psql || echo /Library/PostgreSQL/18/bin/psql)"
"$PSQL" -h 127.0.0.1 -U postgres -d postgres -v ON_ERROR_STOP=1 -f scripts/setup-db.sql
echo "Done: role paios, databases paios and paios_test."
