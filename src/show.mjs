// src/show.mjs — `agent-handoff show [id]`

import { findHandoff, latestHandoff } from './store.mjs';

export async function show(opts) {
  const cwd = opts.cwd || process.cwd();
  const id  = opts.positional?.[0];

  const handoff = id ? findHandoff(cwd, id) : latestHandoff(cwd);

  if (!handoff) {
    console.error(id
      ? `No handoff found matching: ${id}`
      : 'No handoffs found. Run a Claude Code session first.'
    );
    process.exit(1);
  }

  process.stdout.write(handoff.content + '\n');
}
