#!/usr/bin/env bash
# Makes macOS back up the database once a day: at 13:00, or when you next log in or wake the computer.
# Run it again after moving the project. --remove stops it and keeps the backups.
set -euo pipefail
source "$(dirname "$0")/db-env.sh"
label=dev.paios.backup
plist="$HOME/Library/LaunchAgents/$label.plist"

launchctl bootout "gui/$UID/$label" 2>/dev/null || true
if [[ "${1:-}" == --remove ]]; then
  rm -f "$plist"
  echo "The daily backup is off. Your backups are still in $BACKUPS"
  exit 0
fi
[[ $# -eq 0 ]] || { echo "Usage: scripts/schedule-backup.sh [--remove]"; exit 1; }

mkdir -p "$BACKUPS" "$(dirname "$plist")"
plutil -create xml1 "$plist"
plutil -insert Label -string "$label" "$plist"
plutil -insert ProgramArguments -json '[]' "$plist"
plutil -insert ProgramArguments.0 -string /bin/bash "$plist"
plutil -insert ProgramArguments.1 -string "$PWD/scripts/backup-db.sh" "$plist"
plutil -insert ProgramArguments.2 -string --daily "$plist"
plutil -insert RunAtLoad -bool true "$plist"
plutil -insert StartCalendarInterval -json '{"Hour":13,"Minute":0}' "$plist"
plutil -insert StandardOutPath -string "$BACKUPS/daily.log" "$plist"
plutil -insert StandardErrorPath -string "$BACKUPS/daily.log" "$plist"
plutil -lint -s "$plist"
launchctl bootstrap "gui/$UID" "$plist"
echo "On. The database is saved to $BACKUPS once a day."
