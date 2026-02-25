#!/usr/bin/env bash
# install.sh — Wire agent-handoff into any repo in one command.
#
# Usage:
#   ./install.sh                    # gitignore .agent-handoffs/ (default)
#   ./install.sh --commit-handoffs  # track handoffs in git (team sharing)

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
CLAUDE_DIR="$REPO_ROOT/.claude"
HOOKS_DIR="$CLAUDE_DIR/hooks"
GITIGNORE="$REPO_ROOT/.gitignore"
COMMIT_HANDOFFS=false

for arg in "$@"; do
  [[ "$arg" == "--commit-handoffs" ]] && COMMIT_HANDOFFS=true
done

echo "Installing agent-handoff into: $REPO_ROOT"

# 1. Create directories
mkdir -p "$HOOKS_DIR"
mkdir -p "$REPO_ROOT/.agent-handoffs"

# 2. Copy and chmod hook scripts
cp "$SCRIPT_DIR/hooks/on-stop.sh"  "$HOOKS_DIR/on-stop.sh"
cp "$SCRIPT_DIR/hooks/on-start.sh" "$HOOKS_DIR/on-start.sh"
chmod +x "$HOOKS_DIR/on-stop.sh" "$HOOKS_DIR/on-start.sh"
echo "  Copied hooks → $HOOKS_DIR/"

# 3. Merge into .claude/settings.json (non-destructive — preserves existing hooks)
SETTINGS_FILE="$CLAUDE_DIR/settings.json"
NEW_HOOKS=$(cat <<'HOOKS_JSON'
{
  "Stop": [{"hooks": [{"type": "command", "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/on-stop.sh", "timeout": 60, "statusMessage": "Saving session handoff..."}]}],
  "SessionStart": [{"hooks": [{"type": "command", "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/on-start.sh", "timeout": 15, "statusMessage": "Loading last handoff..."}]}]
}
HOOKS_JSON
)

if [[ -f "$SETTINGS_FILE" ]]; then
  MERGED=$(jq --argjson h "$NEW_HOOKS" '.hooks = ((.hooks // {}) * $h)' "$SETTINGS_FILE")
  echo "$MERGED" > "$SETTINGS_FILE"
  echo "  Updated $SETTINGS_FILE"
else
  echo "{\"hooks\": $NEW_HOOKS}" | jq . > "$SETTINGS_FILE"
  echo "  Created $SETTINGS_FILE"
fi

# 4. Update .gitignore
if [[ "$COMMIT_HANDOFFS" == false ]]; then
  if ! grep -q "\.agent-handoffs" "$GITIGNORE" 2>/dev/null; then
    printf '\n# agent-handoff session context\n.agent-handoffs/\n' >> "$GITIGNORE"
    echo "  Added .agent-handoffs/ to .gitignore"
  fi
else
  echo "  --commit-handoffs: .agent-handoffs/ will be tracked in git"
fi

echo ""
echo "Done. agent-handoff is installed."
echo ""
echo "  On session end   → handoff saved to .agent-handoffs/"
echo "  On session start → last handoff injected as context"
echo ""
echo "Commands:"
echo "  agent-handoff list        list all handoffs"
echo "  agent-handoff show        view latest handoff"
echo "  agent-handoff show <id>   view specific handoff"
