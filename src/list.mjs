// src/list.mjs — `agent-handoff list`

import { listHandoffs } from './store.mjs';

export async function list(opts) {
  const cwd      = opts.cwd || process.cwd();
  const handoffs = listHandoffs(cwd);

  if (!handoffs.length) {
    console.log('No handoffs yet for this project.');
    console.log(`Run a Claude Code session — handoffs are saved to .agent-handoffs/`);
    return;
  }

  console.log(`\nHandoffs for ${cwd}:\n`);
  handoffs.forEach((h, i) => {
    const marker = i === 0 ? ' (latest)' : '';
    console.log(`  ${h.id}${marker}`);
  });
  console.log('');
  console.log(`agent-handoff show            — view latest`);
  console.log(`agent-handoff show <id>       — view specific handoff`);
}
