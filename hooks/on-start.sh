#!/usr/bin/env bash
# hooks/on-start.sh — Claude Code SessionStart hook
# Injects the latest handoff as context at the start of a new session.
# Output: JSON with hookSpecificOutput.additionalContext read by Claude Code.

set -euo pipefail

HOOK_INPUT=$(cat)
CWD=$(echo "$HOOK_INPUT" | jq -r '.cwd // ""')

# Get the handoff content (stdout from inject command)
HANDOFF=$(echo "$HOOK_INPUT" \
  | npx --yes agent-handoff inject --cwd "$CWD" 2>/dev/null \
  || echo "")

# Nothing to inject — exit cleanly without emitting JSON
if [[ -z "$HANDOFF" ]]; then
  exit 0
fi

# Wrap in the SessionStart additionalContext protocol.
# jq --arg safely handles all special characters in the markdown.
jq -n --arg ctx "$HANDOFF" '{
  "hookSpecificOutput": {
    "hookEventName": "SessionStart",
    "additionalContext": $ctx
  }
}'

exit 0
