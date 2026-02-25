// src/capture.mjs — `agent-handoff capture`
// Called by on-stop.sh with full hook JSON on stdin.

import { parseTranscript, formatDuration } from './parse.mjs';
import { enhanceWithClaude }               from './enhance.mjs';
import { formatHandoff }                   from './format.mjs';
import { saveHandoff }                     from './store.mjs';
import { getGitBranch, getProjectName }    from './git.mjs';
import { readStdin }                       from './utils.mjs';

export async function capture(opts) {
  const raw = await readStdin();
  let hookData = {};
  try { hookData = JSON.parse(raw); } catch { /* not JSON — fine */ }

  const transcriptPath = hookData.transcript_path;
  const cwd            = opts.cwd || hookData.cwd || process.cwd();
  const sessionId      = opts.sessionId || hookData.session_id || 'unknown';

  if (!transcriptPath) {
    process.stderr.write('agent-handoff: no transcript_path in hook input — skipping\n');
    return;
  }

  let parsed;
  try {
    parsed = await parseTranscript(transcriptPath);
  } catch (err) {
    process.stderr.write(`agent-handoff: parse error: ${err.message}\n`);
    return;
  }

  const branch   = getGitBranch(cwd);
  const project  = getProjectName(cwd);
  const date     = new Date().toISOString().substring(0, 10);
  const duration = formatDuration(parsed.durationMs);
  const meta     = { project, branch, sessionId, date, duration };

  let enhanced = null;
  if (process.env.ANTHROPIC_API_KEY) {
    try {
      enhanced = await enhanceWithClaude(parsed, meta);
    } catch (err) {
      process.stderr.write(`agent-handoff: enhancement failed (using parse-only): ${err.message}\n`);
    }
  }

  const markdown = formatHandoff(parsed, enhanced, meta);
  const saved    = saveHandoff(cwd, markdown, { parsed, enhanced, meta }, meta);

  process.stderr.write(`agent-handoff: handoff saved → ${saved.id}\n`);
}
