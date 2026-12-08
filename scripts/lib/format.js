'use strict';
/**
 * Best-effort formatter run after an edit. It only uses formatters the
 * project already has (a local node_modules binary, or ruff/shfmt when the
 * project configures them), so it never installs anything and never changes
 * formatting conventions a project has not opted into.
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { gitRoot } = require('./session');

const TIMEOUT_MS = 15000;

function exists(p) {
  try { return fs.existsSync(p); } catch { return false; }
}

function onPath(bin) {
  const r = spawnSync(process.platform === 'win32' ? 'where' : 'which', [bin], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.split('\n')[0].trim() : null;
}

function hasAny(root, names) {
  return names.some(n => exists(path.join(root, n)));
}

function pyprojectHas(root, section) {
  try {
    return fs.readFileSync(path.join(root, 'pyproject.toml'), 'utf8').includes(section);
  } catch {
    return false;
  }
}

/** Decide which formatter (if any) applies to `file`. Returns { cmd, args } or null. */
function formatterFor(file) {
  const abs = path.resolve(file);
  const root = gitRoot(path.dirname(abs)) || path.dirname(abs);
  const ext = path.extname(abs).toLowerCase();

  if (['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.json', '.css', '.scss', '.md', '.html', '.yml', '.yaml'].includes(ext)) {
    const local = path.join(root, 'node_modules', '.bin', 'prettier');
    const configured = hasAny(root, ['.prettierrc', '.prettierrc.json', '.prettierrc.js', '.prettierrc.cjs', '.prettierrc.yaml', 'prettier.config.js', 'prettier.config.cjs', 'prettier.config.mjs']);
    if (exists(local) && configured) return { cmd: local, args: ['--write', '--log-level', 'warn', abs], cwd: root };
    const biome = path.join(root, 'node_modules', '.bin', 'biome');
    if (exists(biome) && hasAny(root, ['biome.json', 'biome.jsonc'])) return { cmd: biome, args: ['format', '--write', abs], cwd: root };
    return null;
  }
  if (['.py', '.pyi'].includes(ext)) {
    const configured = hasAny(root, ['ruff.toml', '.ruff.toml']) || pyprojectHas(root, '[tool.ruff');
    const venvRuff = path.join(root, '.venv', 'bin', 'ruff');
    const ruff = exists(venvRuff) ? venvRuff : onPath('ruff');
    if (configured && ruff) return { cmd: ruff, args: ['format', '--quiet', abs], cwd: root };
    return null;
  }
  if (['.sh', '.bash'].includes(ext)) {
    const shfmt = onPath('shfmt');
    if (shfmt && hasAny(root, ['.editorconfig'])) return { cmd: shfmt, args: ['-w', abs], cwd: root };
    return null;
  }
  return null;
}

/** Run the formatter for `file`. Returns a short note, or null if nothing ran. */
function formatFile(file) {
  if (!file || !exists(file)) return null;
  const f = formatterFor(file);
  if (!f) return null;
  const r = spawnSync(f.cmd, f.args, { cwd: f.cwd, encoding: 'utf8', timeout: TIMEOUT_MS });
  if (r.error || r.status !== 0) {
    const msg = (r.stderr || r.error?.message || '').trim().split('\n')[0];
    return `Formatter ${path.basename(f.cmd)} failed on ${path.basename(file)}${msg ? `: ${msg}` : ''}`;
  }
  return null;
}

module.exports = { formatterFor, formatFile };
