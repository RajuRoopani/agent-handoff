// src/store.mjs — .agent-handoffs/ filesystem storage

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DIR_NAME = '.agent-handoffs';

export function handoffDir(cwd) {
  const dir = path.join(cwd, DIR_NAME);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/**
 * Save handoff markdown + raw JSON to .agent-handoffs/
 * Filename: YYYY-MM-DD_HH-MM-SS_{shortId}
 */
export function saveHandoff(cwd, markdown, data, meta) {
  const dir     = handoffDir(cwd);
  const shortId = (meta.sessionId || crypto.randomUUID()).substring(0, 8);
  const stamp   = new Date().toISOString()
    .replace('T', '_').replace(/:/g, '-').substring(0, 19);
  const base    = `${stamp}_${shortId}`;

  fs.writeFileSync(path.join(dir, `${base}.md`),   markdown,                      'utf8');
  fs.writeFileSync(path.join(dir, `${base}.json`), JSON.stringify(data, null, 2), 'utf8');

  return { id: base, mdPath: path.join(dir, `${base}.md`) };
}

/** Most recent handoff, or null. */
export function latestHandoff(cwd) {
  const dir = path.join(cwd, DIR_NAME);
  if (!fs.existsSync(dir)) return null;

  const files = fs.readdirSync(dir).filter(f => f.endsWith('.md')).sort().reverse();
  if (!files.length) return null;

  return {
    id:      files[0].replace('.md', ''),
    path:    path.join(dir, files[0]),
    content: fs.readFileSync(path.join(dir, files[0]), 'utf8'),
  };
}

/** All handoffs, most recent first. */
export function listHandoffs(cwd) {
  const dir = path.join(cwd, DIR_NAME);
  if (!fs.existsSync(dir)) return [];

  return fs.readdirSync(dir)
    .filter(f => f.endsWith('.md'))
    .sort().reverse()
    .map(f => ({
      id:   f.replace('.md', ''),
      path: path.join(dir, f),
      date: f.substring(0, 10),
    }));
}

/** Find by full or partial ID. */
export function findHandoff(cwd, id) {
  const dir = path.join(cwd, DIR_NAME);
  if (!fs.existsSync(dir)) return null;

  const match = fs.readdirSync(dir)
    .filter(f => f.endsWith('.md'))
    .find(f => f.startsWith(id) || f.includes(id));

  if (!match) return null;
  return {
    id:      match.replace('.md', ''),
    path:    path.join(dir, match),
    content: fs.readFileSync(path.join(dir, match), 'utf8'),
  };
}
