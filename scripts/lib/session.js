'use strict';
/**
 * Session memory shared by Claude Code and Cursor.
 *
 * Notes live outside any repository, under $DEVKIT_HOME (default ~/.devkit),
 * so nothing personal is ever committed by accident:
 *
 *   ~/.devkit/sessions/<project-slug>.md   rolling notes written by /save-session and pre-compact
 *   ~/.devkit/lessons.md                   cross-project lessons written by /learn
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const MAX_CONTEXT_CHARS = 4000;
const MAX_SNAPSHOTS = 20;

function devkitHome(env = process.env) {
  const configured = String(env.DEVKIT_HOME || '').trim();
  if (configured) return path.resolve(configured.replace(/^~(?=$|\/)/, os.homedir()));
  return path.join(os.homedir(), '.devkit');
}

/** Stable, filesystem-safe name for a project directory. */
function projectSlug(cwd) {
  const root = gitRoot(cwd) || path.resolve(cwd || process.cwd());
  const base = path.basename(root).toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return base || 'root';
}

function git(cwd, args) {
  try {
    return execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 3000,
    }).trim();
  } catch {
    return '';
  }
}

function gitRoot(cwd) {
  return git(cwd || process.cwd(), ['rev-parse', '--show-toplevel']) || null;
}

function gitSummary(cwd) {
  if (!gitRoot(cwd)) return null;
  const branch = git(cwd, ['symbolic-ref', '--short', '-q', 'HEAD'])
    || `(detached at ${git(cwd, ['rev-parse', '--short', 'HEAD']) || 'unknown'})`;
  const status = git(cwd, ['status', '--porcelain']);
  const changed = status ? status.split('\n').length : 0;
  const last = git(cwd, ['log', '-1', '--format=%h %s (%cr)']);
  return { branch, changed, last };
}

function sessionFile(cwd, env = process.env) {
  return path.join(devkitHome(env), 'sessions', `${projectSlug(cwd)}.md`);
}

function readTail(file, maxChars) {
  try {
    const text = fs.readFileSync(file, 'utf8');
    return text.length > maxChars ? `…${text.slice(-maxChars)}` : text;
  } catch {
    return '';
  }
}

/** Context injected at session start: git state, last session notes and lessons. */
function sessionStartContext(cwd, env = process.env) {
  const parts = [];
  const g = gitSummary(cwd);
  if (g) {
    parts.push(`Git: branch \`${g.branch}\`, ${g.changed} uncommitted file(s). Last commit: ${g.last || 'none'}.`);
    if (['main', 'master'].includes(g.branch)) {
      parts.push('You are on the default branch: create a feature branch before committing.');
    }
  }
  const notes = readTail(sessionFile(cwd, env), MAX_CONTEXT_CHARS / 2);
  if (notes.trim()) parts.push(`Previous session notes for this project (most recent last):\n${notes.trim()}`);
  const lessons = readTail(path.join(devkitHome(env), 'lessons.md'), MAX_CONTEXT_CHARS / 2);
  if (lessons.trim()) parts.push(`Lessons learned in earlier sessions:\n${lessons.trim()}`);
  return parts.join('\n\n');
}

/** Append a short snapshot to the project's session file, keeping only the newest entries. */
function appendSnapshot(cwd, heading, body, env = process.env) {
  const file = sessionFile(cwd, env);
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const stamp = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const entry = `\n## ${stamp} — ${heading}\n\n${String(body || '').trim()}\n`;
  let existing = '';
  try { existing = fs.readFileSync(file, 'utf8'); } catch { /* first snapshot */ }
  const entries = (existing + entry).split(/\n(?=## \d{4}-)/).filter(s => s.trim());
  const kept = entries.slice(-MAX_SNAPSHOTS).join('\n');
  fs.writeFileSync(file, `${kept.trim()}\n`, { mode: 0o600 });
  return file;
}

function snapshotBody(cwd) {
  const g = gitSummary(cwd);
  if (!g) return 'Not a git repository.';
  const files = git(cwd, ['status', '--porcelain']).split('\n').filter(Boolean).slice(0, 15);
  return [
    `Branch: ${g.branch}`,
    `Last commit: ${g.last || 'none'}`,
    files.length ? `Uncommitted:\n${files.map(f => `- ${f.trim()}`).join('\n')}` : 'Working tree clean.',
  ].join('\n');
}

/** Files changed in the working tree (relative to the repo root). */
function changedFiles(cwd) {
  const root = gitRoot(cwd);
  if (!root) return [];
  const out = git(root, ['diff', '--name-only', 'HEAD']) + '\n' + git(root, ['ls-files', '--others', '--exclude-standard']);
  return [...new Set(out.split('\n').map(s => s.trim()).filter(Boolean))].map(f => path.join(root, f));
}

module.exports = {
  devkitHome,
  projectSlug,
  gitRoot,
  gitSummary,
  sessionFile,
  sessionStartContext,
  appendSnapshot,
  snapshotBody,
  changedFiles,
};
