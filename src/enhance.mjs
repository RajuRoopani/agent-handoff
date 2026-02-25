// src/enhance.mjs — optional Claude API enhancement
// Only runs when ANTHROPIC_API_KEY is set.

import Anthropic from '@anthropic-ai/sdk';

const SYSTEM_PROMPT = `You are a precise technical writer specializing in software development handoff documents.

You will receive a summary of a Claude Code session: files changed, bash commands run, and conversation excerpts.

Return ONLY a JSON block with this exact schema:

\`\`\`json
{
  "completed":    ["one completed task per item — max 6"],
  "inProgress":   ["work started but not finished — max 6"],
  "keyDecisions": ["architecture or approach decisions made — max 6"],
  "watchOut":     ["gotchas or broken states the next session must know — max 6"],
  "nextSteps":    ["prioritized next actions, most urgent first — max 6"]
}
\`\`\`

Rules:
- Each item is one concise sentence (max 15 words)
- completed: tasks that were actually finished and verified
- inProgress: tasks where work started but no confirmed finish was seen
- keyDecisions: choices that constrain future work (e.g. "chose RS256 over HS256")
- watchOut: anything that could break the next session if ignored
- nextSteps: ordered from most to least urgent
- Empty sections return []
- No commentary outside the JSON block`;

export async function enhanceWithClaude(parsed, meta) {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const contextBlock = buildContextBlock(parsed, meta);

  const response = await client.messages.create({
    model:      'claude-sonnet-4-6',
    max_tokens: 1024,
    system:     SYSTEM_PROMPT,
    messages:   [{ role: 'user', content: contextBlock }],
  });

  const text = response.content
    .filter(b => b.type === 'text')
    .map(b => b.text)
    .join('\n');

  const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/);
  if (!jsonMatch) throw new Error('Claude response did not contain expected JSON block');

  return JSON.parse(jsonMatch[1]);
}

function buildContextBlock(parsed, meta) {
  const lines = [];
  lines.push(`## Session: ${meta.project} — branch: ${meta.branch}`);
  lines.push(`Duration: ${meta.duration} | Session: ${meta.sessionId}`);
  lines.push('');

  if (parsed.filesEdited.length) {
    lines.push('## Files Changed');
    parsed.filesEdited.forEach(f => lines.push(`- ${f}`));
    lines.push('');
  }

  if (parsed.commands.length) {
    lines.push('## Commands Run (last 20)');
    parsed.commands.slice(-20).forEach(c => lines.push(`$ ${c.substring(0, 120)}`));
    lines.push('');
  }

  if (parsed.userMessages.length) {
    lines.push('## User Requests (last 5)');
    parsed.userMessages.slice(-5).forEach(m => lines.push(`> ${m.substring(0, 200)}`));
    lines.push('');
  }

  if (parsed.assistantMessages.length) {
    lines.push('## Last Assistant Response (excerpt)');
    lines.push(parsed.assistantMessages[parsed.assistantMessages.length - 1].substring(0, 600));
    lines.push('');
  }

  return lines.join('\n');
}
