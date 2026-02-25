# agent-handoff

> Never re-explain your codebase again.

**agent-handoff** automatically captures what happened at the end of every Claude Code session and injects it as context at the start of the next one.

```
Session ends   →  handoff packet saved to .agent-handoffs/
Session starts →  last handoff injected as context automatically
```

---

## The problem

Every Claude Code session starts from zero. You spend 20+ minutes re-explaining:
- What you're building and where you left off
- Decisions made in previous sessions
- What's broken, what's in progress, what to do next

**agent-handoff solves this with zero manual effort.**

---

## What a handoff looks like

```markdown
# Agent Handoff — my-service — 2026-02-25
**Session**: `abc12345` | **Duration**: 47m 12s | **Branch**: `feat/auth-refactor`

## ✅ Completed
- Extracted JWTService from AuthController into its own module
- Added refresh token rotation with 7-day TTL
- All 47 tests passing

## 🔄 In Progress
- Token revocation not started — needs Redis integration

## 🧠 Key Decisions
- Chose RS256 over HS256 for audit compliance (ADO-8821)
- Kept /v1/auth legacy endpoint — 3 downstream services still on it

## ⚠️ Watch Out For
- UserService.getById() signature changed — payments-svc is a caller
- Rate limiter test is flaky, known issue, safe to ignore

## ▶️ Next Steps
1. Implement Redis TTL in TokenRevocationService
2. Update payments-svc client to new getById() signature
3. Open PR — draft ready, needs description + ticket link

## 📁 Files Changed
- `src/auth/JWTService.ts` — created
- `src/auth/AuthController.ts` — modified
- `src/auth/RefreshTokenStore.ts` — created
- `tests/auth/JWTService.test.ts` — created
```

---

## Install

```bash
# Into any repo — one command
curl -fsSL https://raw.githubusercontent.com/RajuRoopani/agent-handoff/main/install.sh | bash

# Or clone and install manually
git clone https://github.com/RajuRoopani/agent-handoff
cd your-repo && bash ../agent-handoff/install.sh
```

That's it. Claude Code picks up `.claude/settings.json` automatically.

### Optional: AI-enhanced summaries

Set `ANTHROPIC_API_KEY` in your environment to enable Claude-powered summarization.
Without it, agent-handoff still works using transcript parsing alone.

```bash
export ANTHROPIC_API_KEY=sk-ant-...
```

---

## How it works

Two Claude Code hooks do all the work:

```
┌──────────────────────────────────────────────────────────┐
│  SESSION ENDS                                            │
│                                                          │
│  Stop hook → on-stop.sh                                 │
│    → reads JSONL transcript (files edited, commands run) │
│    → [optional] calls claude-sonnet-4-6 for summary      │
│    → saves handoff to .agent-handoffs/                   │
└──────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────┐
│  SESSION STARTS                                          │
│                                                          │
│  SessionStart hook → on-start.sh                        │
│    → reads latest handoff from .agent-handoffs/          │
│    → injects it as context before your first message     │
│    → Claude already knows what happened last time        │
└──────────────────────────────────────────────────────────┘
```

---

## CLI commands

```bash
agent-handoff list           # list all handoffs for this project
agent-handoff show           # display the latest handoff
agent-handoff show <id>      # display a specific handoff
```

---

## Storage

Handoffs are saved to `.agent-handoffs/` in your repo root.

```
.agent-handoffs/
├── 2026-02-25_14-30-00_abc12345.md    ← injected into next session
└── 2026-02-25_14-30-00_abc12345.json  ← raw parsed data for tooling
```

By default, `.agent-handoffs/` is added to `.gitignore` (local only).
To share handoffs with your team, install with `--commit-handoffs`:

```bash
bash install.sh --commit-handoffs
```

---

## Org-wide deployment

To enforce handoffs for every engineer on every project, deploy via MDM:

```bash
# macOS managed settings (engineers cannot disable)
# /Library/Application Support/ClaudeCode/managed-settings.json
{
  "hooks": {
    "Stop": [{ "hooks": [{ "type": "command", "command": "/usr/local/share/agent-handoff/hooks/on-stop.sh", "timeout": 60 }] }],
    "SessionStart": [{ "hooks": [{ "type": "command", "command": "/usr/local/share/agent-handoff/hooks/on-start.sh", "timeout": 15 }] }]
  }
}
```

---

## Works with any AI coding agent

Hooks are Claude Code-specific, but the handoff format is plain markdown.
The `.agent-handoffs/` directory can be read by any tool or agent.

---

## Contributing

Ideas for next features:
- `agent-handoff share` — send handoff to a teammate via Slack/email
- Team handoff board — shared web UI showing all active handoffs across repos
- VS Code extension — view handoffs in sidebar
- `agent-handoff search <query>` — search across all past sessions

PRs welcome.

---

## License

MIT
