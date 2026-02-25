// src/format.mjs — renders handoff markdown

export function formatHandoff(parsed, enhanced, meta) {
  const lines = [];

  lines.push(`# Agent Handoff — ${meta.project} — ${meta.date}`);
  lines.push(`**Session**: \`${meta.sessionId}\` | **Duration**: ${meta.duration} | **Branch**: \`${meta.branch}\``);
  lines.push('');

  const completed  = enhanced?.completed    ?? fallbackCompleted(parsed);
  const inProgress = enhanced?.inProgress   ?? [];
  const decisions  = enhanced?.keyDecisions ?? [];
  const watchOut   = enhanced?.watchOut     ?? [];
  const nextSteps  = enhanced?.nextSteps    ?? fallbackNextSteps(parsed);

  section(lines, '✅ Completed',       completed,  '-');
  section(lines, '🔄 In Progress',     inProgress, '-');
  section(lines, '🧠 Key Decisions',   decisions,  '-');
  section(lines, '⚠️  Watch Out For',  watchOut,   '-');
  section(lines, '▶️  Next Steps',      nextSteps,  numbered);

  if (parsed.filesEdited.length) {
    lines.push('## 📁 Files Changed');
    parsed.filesEdited.forEach(f => {
      const tag = parsed.filesCreated.includes(f) ? 'created' : 'modified';
      lines.push(`- \`${f}\` — ${tag}`);
    });
    lines.push('');
  }

  return lines.join('\n');
}

function section(lines, title, items, bullet) {
  lines.push(`## ${title}`);
  if (!items.length) {
    lines.push('*(none)*');
  } else {
    items.forEach((item, i) => {
      const prefix = typeof bullet === 'function' ? bullet(i) : bullet;
      lines.push(`${prefix} ${item}`);
    });
  }
  lines.push('');
}

const numbered = (i) => `${i + 1}.`;

function fallbackCompleted(parsed) {
  const items = [];
  if (parsed.filesEdited.length)
    items.push(`Edited ${parsed.filesEdited.length} file(s): ${parsed.filesEdited.slice(0, 3).join(', ')}`);
  if (parsed.commands.length)
    items.push(`Ran ${parsed.commands.length} command(s)`);
  return items;
}

function fallbackNextSteps(parsed) {
  const last = parsed.userMessages[parsed.userMessages.length - 1];
  if (last) return [`Resume: "${last.substring(0, 100)}"`];
  return [];
}
