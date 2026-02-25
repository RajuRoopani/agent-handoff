// src/parse.mjs — Claude Code JSONL transcript parser

import fs from 'node:fs';
import readline from 'node:readline';

/**
 * Parse a Claude Code JSONL transcript into a structured summary.
 *
 * Transcript format: one JSON object per line, each is either:
 *   { type: "user",      message: { role: "user",      content: [...] } }
 *   { type: "assistant", message: { role: "assistant", content: [...] } }
 *
 * Content blocks inside a message are:
 *   { type: "text",     text: "..." }
 *   { type: "tool_use", name: "Edit"|"Write"|"Bash"|..., input: {...} }
 *
 * @param {string} transcriptPath
 * @returns {Promise<ParsedTranscript>}
 */
export async function parseTranscript(transcriptPath) {
  const result = {
    sessionId:         null,
    startTime:         null,
    endTime:           null,
    filesEdited:       new Set(),
    filesCreated:      new Set(),
    commands:          [],
    userMessages:      [],
    assistantMessages: [],
    toolUses:          [],
  };

  if (!fs.existsSync(transcriptPath)) {
    throw new Error(`Transcript not found: ${transcriptPath}`);
  }

  const fileStream = fs.createReadStream(transcriptPath, 'utf8');
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  for await (const line of rl) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    let entry;
    try { entry = JSON.parse(trimmed); } catch { continue; }

    const { type, message } = entry;
    if (!message) continue;

    // Track timestamps if available
    if (message.timestamp) {
      const ts = new Date(message.timestamp).getTime();
      if (!result.startTime || ts < result.startTime) result.startTime = ts;
      if (!result.endTime   || ts > result.endTime)   result.endTime   = ts;
    }

    const content = Array.isArray(message.content) ? message.content : [];

    if (type === 'user') {
      const texts = content
        .filter(b => b.type === 'text')
        .map(b => b.text?.trim())
        .filter(Boolean);
      if (texts.length) result.userMessages.push(texts.join('\n'));
    }

    if (type === 'assistant') {
      for (const block of content) {
        if (block.type === 'text' && block.text) {
          result.assistantMessages.push(block.text);
        }

        if (block.type === 'tool_use') {
          result.toolUses.push(block);
          const { name, input = {} } = block;

          if (name === 'Edit'  && input.file_path) result.filesEdited.add(input.file_path);
          if (name === 'Write' && input.file_path) {
            result.filesCreated.add(input.file_path);
            result.filesEdited.add(input.file_path);
          }
          if (name === 'Bash'  && input.command)   result.commands.push(input.command);
        }
      }
    }
  }

  result.durationMs    = (result.startTime && result.endTime) ? result.endTime - result.startTime : null;
  result.filesEdited   = [...result.filesEdited].sort();
  result.filesCreated  = [...result.filesCreated].sort();

  return result;
}

export function formatDuration(ms) {
  if (!ms) return 'unknown duration';
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}
