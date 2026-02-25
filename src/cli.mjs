#!/usr/bin/env node
// src/cli.mjs — agent-handoff entry point

import { capture } from './capture.mjs';
import { inject }  from './inject.mjs';
import { list }    from './list.mjs';
import { show }    from './show.mjs';

const [,, command, ...args] = process.argv;

function parseArgs(args) {
  const opts = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--cwd')        opts.cwd       = args[++i];
    if (args[i] === '--session-id') opts.sessionId = args[++i];
  }
  opts.positional = args.filter(a => !a.startsWith('--'));
  return opts;
}

const opts = parseArgs(args);
opts.cwd = opts.cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd();

switch (command) {
  case 'capture': await capture(opts); break;
  case 'inject':  await inject(opts);  break;
  case 'list':    await list(opts);    break;
  case 'show':    await show(opts);    break;
  default:
    console.error(`agent-handoff: unknown command "${command || '(none)'}"`);
    console.error('');
    console.error('Usage:');
    console.error('  agent-handoff capture     generate handoff from current session');
    console.error('  agent-handoff inject      output latest handoff as context');
    console.error('  agent-handoff list        list all handoffs for this project');
    console.error('  agent-handoff show [id]   display a handoff (latest if no id)');
    process.exit(1);
}
