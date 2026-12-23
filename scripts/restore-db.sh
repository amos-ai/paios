#!/usr/bin/env bash
# Replaces everything in the database with a backup. Stop the backend first.
set -euo pipefail
[[ $# -eq 1 && -f "$1" ]] || { echo "Usage: scripts/restore-db.sh <backup file>"; exit 1; }
file="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
source "$(dirname "$0")/db-env.sh"

pg_restore --list "$file" | grep -q "TABLE DATA public flyway_schema_history" || { echo "This is not a PAIOS backup."; exit 1; }
if [[ "$(psql -Atc "select count(*) from pg_stat_activity where datname = current_database() and pid <> pg_backend_pid()")" != 0 ]]; then
  echo "The database is in use. Stop the backend, then try again."; exit 1
fi

echo "Everything in the database \"$PGDATABASE\" will be replaced by $(basename "$file")."
read -r -p 'Type "restore" to continue: ' answer
[[ "$answer" == restore ]] || { echo "Nothing was changed."; exit 1; }

before="$BACKUPS/before-restore-$(date +%Y%m%d-%H%M%S).dump"
backup_to "$before"
echo "What was there is saved in $before"

# Written out in full first: a half-read backup must not be applied. The schema is emptied, so that tables
# newer than the backup do not stay behind. One transaction: it all works, or nothing changes.
sql="$(mktemp)"
trap 'rm -f "$sql"' EXIT
{
  echo 'DROP SCHEMA public CASCADE; CREATE SCHEMA public;'
  pg_restore --no-owner --no-acl --file=- "$file"
} >"$sql"
PGOPTIONS='--client-min-messages=warning' psql --no-psqlrc --quiet --set=ON_ERROR_STOP=1 --single-transaction --file="$sql" >/dev/null
echo "Restored. Start the backend again: it adds any newer tables by itself."
