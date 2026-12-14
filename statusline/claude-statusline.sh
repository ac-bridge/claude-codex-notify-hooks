#!/usr/bin/env bash
# Claude Code custom statusLine script: model, folder, git branch, context %.
# Works with jq (preferred) or node as fallback.
set -euo pipefail

INPUT="$(cat || true)"
if [ -z "$INPUT" ]; then
  exit 0
fi

MODEL=""
DIR=""
PCT=""

if command -v jq >/dev/null 2>&1; then
  MODEL="$(printf '%s' "$INPUT" | jq -r '.model.display_name // "Claude"' 2>/dev/null || echo 'Claude')"
  DIR="$(printf '%s' "$INPUT" | jq -r '.workspace.current_dir // ""' 2>/dev/null || echo '')"
  PCT="$(printf '%s' "$INPUT" | jq -r '.context_window.used_percentage // 0 | floor' 2>/dev/null || echo '0')"
elif command -v node >/dev/null 2>&1; then
  eval "$(printf '%s' "$INPUT" | node -e '
    const d = JSON.parse(require("fs").readFileSync(0, "utf8"));
    const q = (s) => JSON.stringify(String(s ?? ""));
    console.log("MODEL=" + q(d?.model?.display_name || "Claude"));
    console.log("DIR=" + q(d?.workspace?.current_dir || ""));
    console.log("PCT=" + Math.floor(Number(d?.context_window?.used_percentage || 0)));
  ' 2>/dev/null || true)"
else
  echo "[Claude]"
  exit 0
fi

FOLDER="$(basename "${DIR:-.}")"
BRANCH=""
if [ -n "$DIR" ] && [ -d "$DIR" ] && command -v git >/dev/null 2>&1; then
  BRANCH="$(git -C "$DIR" symbolic-ref --short HEAD 2>/dev/null || true)"
fi

OUT="[$MODEL] $FOLDER"
if [ -n "$BRANCH" ]; then
  OUT="$OUT ($BRANCH)"
fi
OUT="$OUT | ctx ${PCT}%"

printf '%s\n' "$OUT"
