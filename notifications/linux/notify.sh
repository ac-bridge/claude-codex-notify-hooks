#!/usr/bin/env bash
set -euo pipefail

TITLE="${1:-Claude Code}"
DEFAULT_MSG="${2:-Finished}"
URGENCY="${3:-normal}"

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

if command -v notify-send >/dev/null 2>&1; then
  notify-send -u "$URGENCY" "$TITLE" "$MSG" >/dev/null 2>&1 || true
fi

if command -v paplay >/dev/null 2>&1 && [ -f /usr/share/sounds/freedesktop/stereo/complete.oga ]; then
  paplay /usr/share/sounds/freedesktop/stereo/complete.oga >/dev/null 2>&1 || true
fi
