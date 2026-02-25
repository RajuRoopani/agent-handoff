// src/git.mjs — git helpers

import { execSync } from 'node:child_process';
import path from 'node:path';

export function getGitBranch(cwd) {
  try {
    return execSync('git rev-parse --abbrev-ref HEAD', {
      cwd, stdio: ['ignore', 'pipe', 'ignore']
    }).toString().trim();
  } catch {
    return 'unknown';
  }
}

export function getProjectName(cwd) {
  try {
    const remote = execSync('git remote get-url origin', {
      cwd, stdio: ['ignore', 'pipe', 'ignore']
    }).toString().trim();
    // handles both ssh (git@github.com:org/repo.git) and https URLs
    return remote.split('/').pop().replace(/\.git$/, '');
  } catch {
    return path.basename(cwd);
  }
}
