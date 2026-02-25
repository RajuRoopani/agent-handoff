#!/usr/bin/env bash
# hooks/on-stop.sh — Claude Code Stop hook
# Captures a handoff packet when a session ends.
# Pipes the full hook JSON to `agent-handoff capture`.
# ALWAYS exits 0 — a capture failure must never block Claude from stopping.

set -euo pipefail

HOOK_INPUT=$(cat)

SESSION_ID=$(echo "$HOOK_INPUT" | jq -r '.session_id    // "unknown"')
CWD=$(echo "$HOOK_INPUT"        | jq -r '.cwd           // ""')
TRANSCRIPT=$(echo "$HOOK_INPUT" | jq -r '.transcript_path // ""')

# Nothing to do if no transcript (e.g. empty session)
if [[ -z "$TRANSCRIPT" ]]; then
  exit 0
fi

# Delegate to CLI — pipe original hook JSON so CLI can read transcript_path
echo "$HOOK_INPUT" \
  | npx --yes agent-handoff capture \
      --cwd "$CWD" \
      --session-id "$SESSION_ID" \
      2>>/tmp/agent-handoff.log \
  || true  # never block Claude from stopping on failure

exit 0
