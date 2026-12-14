#!/usr/bin/env bash
set -euo pipefail

TITLE="${1:-Claude Code}"
DEFAULT_MSG="${2:-Finished}"
SOUND="${3:-Glass}"

MSG="$DEFAULT_MSG"
if [ ! -t 0 ]; then
  INPUT="$(cat || true)"
  if [ -n "$INPUT" ] && command -v jq >/dev/null 2>&1; then
    PARSED="$(printf '%s' "$INPUT" | jq -r '.message // empty' 2>/dev/null || true)"
    if [ -n "$PARSED" ]; then
      MSG="$PARSED"
    fi
  fi
fi

if command -v terminal-notifier >/dev/null 2>&1; then
  terminal-notifier -title "$TITLE" -message "$MSG" -sound "$SOUND" >/dev/null 2>&1 || true
elif command -v osascript >/dev/null 2>&1; then
  # Pass values via argv to avoid AppleScript injection from dynamic hook payloads.
  osascript - "$TITLE" "$MSG" "$SOUND" >/dev/null 2>&1 <<'EOF' || true
on run argv
  display notification (item 2 of argv) with title (item 1 of argv) sound name (item 3 of argv)
end run
EOF
fi
