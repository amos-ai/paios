# Shared by the backup scripts: where the database is, and PostgreSQL's own tools. Source it, do not run it.
umask 077
cd "$(dirname "${BASH_SOURCE[0]}")/.."

# Like the app, a real environment variable takes precedence over .env.
setting() {
  local value="${!1:-}"
  [[ -n "$value" ]] || value="$(grep "^$1=" .env 2>/dev/null | head -1 | cut -d= -f2- || true)"
  printf '%s' "${value:-${2:-}}"
}

url="$(setting DB_URL jdbc:postgresql://127.0.0.1:5432/paios)"
[[ "$url" =~ ^jdbc:postgresql://([^:/]+)(:([0-9]+))?/([^?]+) ]] || { echo "Cannot read DB_URL"; exit 1; }
export PGHOST="${BASH_REMATCH[1]}" PGPORT="${BASH_REMATCH[3]:-5432}" PGDATABASE="${BASH_REMATCH[4]}"
export PGUSER="$(setting DB_USERNAME paios)" PGPASSWORD="$(setting DB_PASSWORD)"
[[ -n "$PGPASSWORD" ]] || { echo "DB_PASSWORD is not set in .env"; exit 1; }

# PostgreSQL's installer does not put its tools on the PATH.
command -v pg_dump >/dev/null || PATH="/Library/PostgreSQL/18/bin:$PATH"

# Outside the project, so that a backup can never be committed.
BACKUPS="${PAIOS_BACKUP_DIR:-$HOME/PAIOS-backups}"

# Writes a checked backup to the given file. Until it is complete it has another name.
backup_to() {
  mkdir -p "$BACKUPS"
  if pg_dump --format=custom --no-owner --no-acl --file="$1.partial" && pg_restore --list "$1.partial" >/dev/null; then
    mv "$1.partial" "$1"
  else
    rm -f "$1.partial"
    echo "$(date '+%Y-%m-%d %H:%M') The backup failed."
    return 1
  fi
}
