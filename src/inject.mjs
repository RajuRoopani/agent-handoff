// src/inject.mjs — `agent-handoff inject`
// Outputs latest handoff markdown to stdout.
// on-start.sh wraps it in the SessionStart additionalContext JSON.

import { latestHandoff } from './store.mjs';

export async function inject(opts) {
  const cwd     = opts.cwd || process.cwd();
  const handoff = latestHandoff(cwd);

  if (!handoff) {
    process.exit(0); // nothing to inject — on-start.sh handles empty stdout gracefully
  }

  process.stdout.write(handoff.content);
}
