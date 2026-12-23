#!/usr/bin/env bash
# Saves the whole database to one file in ~/PAIOS-backups and keeps the newest 30.
# --daily does nothing if there is a backup from today. schedule-backup.sh uses it.
set -euo pipefail
if [[ "${1:-}" == --daily ]]; then
  # Nobody watches the daily one, so a failure must show itself.
  trap '[[ $? = 0 ]] || osascript -e "display notification \"The daily backup failed. The reason is in daily.log, beside your backups.\" with title \"PAIOS\"" >/dev/null 2>&1 || true' EXIT
fi
source "$(dirname "$0")/db-env.sh"
KEEP=30

if [[ "${1:-}" == --daily ]]; then
  if compgen -G "$BACKUPS/paios-$(date +%Y%m%d)-*.dump" >/dev/null; then exit 0; fi
elif [[ $# -gt 0 ]]; then
  echo "Usage: scripts/backup-db.sh [--daily]"; exit 1
fi

file="$BACKUPS/paios-$(date +%Y%m%d-%H%M%S).dump"
backup_to "$file"
echo "Saved $file"

# The names sort by date. Backups made before a restore have another name and are never deleted.
ls -1 "$BACKUPS"/paios-[0-9]*.dump | sort -r | tail -n +$((KEEP + 1)) | while IFS= read -r old; do rm -- "$old"; done
