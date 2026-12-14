#!/usr/bin/env bash
set -euo pipefail

# Set AGENT_NTFY_TOPIC in your shell profile to a private, hard-to-guess topic name.
# Example: export AGENT_NTFY_TOPIC="my-agent-alerts-9f4a2c8e"
TOPIC="${AGENT_NTFY_TOPIC:-}"
if [ -z "$TOPIC" ]; then
  echo "AGENT_NTFY_TOPIC is not set; skipping ntfy push." >&2
  exit 0
fi

TITLE="${1:-Coding Agent}"
MSG="${2:-Finished}"
PRIORITY="${3:-default}"
SERVER="${AGENT_NTFY_SERVER:-https://ntfy.sh}"

curl -sS --max-time 5 -o /dev/null \
  -H "Title: $TITLE" \
  -H "Priority: $PRIORITY" \
  -d "$MSG" \
  "$SERVER/$TOPIC" || true
