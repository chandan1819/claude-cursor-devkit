'use strict';
/**
 * Installer core: builds a list of planned file operations for Claude Code
 * and/or Cursor, applies them safely, and records a manifest for uninstall.
 *
 * Safety properties:
 *  - Never overwrites a file it did not write before (unless force), and backs
 *    up anything it replaces.
 *  - JSON configs (settings.json, hooks.json) are merged, not replaced: only
 *    entries that run this repo's hook scripts are added or removed.
 *  - Uninstall deletes only files whose content still matches what was installed.
 */

const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const render = require('./render');
const { devkitHome } = require('./session');

const REPO_ROOT = path.resolve(__dirname, '..', '..');
const HOOK_MARKER = /scripts[\\/]hooks[\\/](claude|cursor)\.js/;

const sha = text => crypto.createHash('sha256').update(text).digest('hex');

function listDir(dir, filter = () => true) {
  try {
    return fs.readdirSync(dir).filter(filter).sort();
  } catch {
    return [];
  }
}

function read(p) {
  return fs.readFileSync(p, 'utf8');
}

/** Enumerate repo sources once. */
function sources(root = REPO_ROOT) {
  const rules = [];
  for (const group of listDir(path.join(root, 'rules'), d => fs.statSync(path.join(root, 'rules', d)).isDirectory())) {
    for (const file of listDir(path.join(root, 'rules', group), f => f.endsWith('.md'))) {
      rules.push({ group, name: file.replace(/\.md$/, ''), file: path.join(root, 'rules', group, file) });
    }
  }
  const md = dir => listDir(path.join(root, dir), f => f.endsWith('.md')).map(f => ({ name: f.replace(/\.md$/, ''), file: path.join(root, dir, f) }));
  const skills = listDir(path.join(root, 'skills'), d => fs.existsSync(path.join(root, 'skills', d, 'SKILL.md')))
    .map(name => ({ name, dir: path.join(root, 'skills', name) }));
  return { rules, agents: md('agents'), commands: md('commands'), skills };
}

function skillFiles(skillDir) {
  const out = [];
  (function walk(dir, rel) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, entry.name);
      const r = path.join(rel, entry.name);
      if (entry.isDirectory()) walk(abs, r);
      else out.push({ abs, rel: r });
    }
  })(skillDir, '');
  return out;
}

/**
 * Build the plan. Options:
 *   target: 'claude' | 'cursor'
 *   scope:  'user' | 'project'
 *   project: absolute project dir (scope=project)
 *   mode:   'plugin' | 'copy' (claude only; plugin = rules only, the rest comes from the plugin)
 *   home:   home directory override (tests)
 *   with:   subset of ['rules','agents','commands','skills','hooks']
 */
function plan(opts) {
  const home = opts.home || os.homedir();
  const root = opts.root || REPO_ROOT;
  const src = sources(root);
  const want = new Set(opts.with || ['rules', 'agents', 'commands', 'skills', 'hooks']);
  const files = [];
  const merges = [];
  const notes = [];

  if (opts.target === 'claude') {
    const base = opts.scope === 'project' ? path.join(opts.project, '.claude') : path.join(home, '.claude');
    const copy = opts.mode === 'copy';
    if (want.has('rules')) {
      for (const r of src.rules) {
        files.push({ dest: path.join(base, 'rules', 'devkit', r.group, `${r.name}.md`), content: render.claudeRule(read(r.file)) });
      }
    }
    if (copy) {
      if (want.has('agents')) src.agents.forEach(a => files.push({ dest: path.join(base, 'agents', `${a.name}.md`), content: read(a.file) }));
      if (want.has('commands')) src.commands.forEach(c => files.push({ dest: path.join(base, 'commands', `${c.name}.md`), content: read(c.file) }));
      if (want.has('skills')) {
        for (const s of src.skills) {
          for (const f of skillFiles(s.dir)) files.push({ dest: path.join(base, 'skills', s.name, f.rel), content: read(f.abs) });
        }
      }
      if (want.has('hooks')) {
        const hooks = JSON.parse(render.withRoot(read(path.join(root, 'hooks', 'hooks.json')), root)).hooks;
        merges.push({ kind: 'claude-settings', dest: path.join(base, 'settings.json'), hooks });
      }
    } else {
      notes.push(
        'Agents, commands, skills and hooks come from the Claude Code plugin. In Claude Code run:',
        '  /plugin marketplace add chandan1819/claude-cursor-devkit',
        '  /plugin install devkit@claude-cursor-devkit',
        '(or re-run with --mode copy to copy them into ~/.claude instead).',
      );
    }
  } else if (opts.target === 'cursor') {
    const base = opts.scope === 'project' ? path.join(opts.project, '.cursor') : path.join(home, '.cursor');
    if (want.has('rules')) {
      if (opts.scope === 'project') {
        for (const r of src.rules) {
          files.push({ dest: path.join(base, 'rules', `devkit-${r.group}-${r.name}.mdc`), content: render.cursorRule(read(r.file)) });
        }
      } else {
        notes.push(
          'Cursor has no user-level rule files. Install rules per project with:',
          '  node scripts/install.js cursor --project <path>',
          'and paste rules/common/profile.md into Cursor Settings → Rules → User Rules.',
        );
      }
    }
    if (want.has('agents')) src.agents.forEach(a => files.push({ dest: path.join(base, 'agents', `${a.name}.md`), content: render.cursorAgent(read(a.file)) }));
    if (want.has('commands')) src.commands.forEach(c => files.push({ dest: path.join(base, 'commands', `${c.name}.md`), content: render.cursorCommand(c.name, read(c.file)) }));
    if (want.has('skills')) {
      for (const s of src.skills) {
        for (const f of skillFiles(s.dir)) files.push({ dest: path.join(base, 'skills', s.name, f.rel), content: read(f.abs) });
      }
    }
    if (want.has('hooks')) {
      const hooks = JSON.parse(render.withRoot(read(path.join(root, 'hooks', 'cursor-hooks.template.json')), root)).hooks;
      merges.push({ kind: 'cursor-hooks', dest: path.join(base, 'hooks.json'), hooks });
    }
  } else {
    throw new Error(`unknown target: ${opts.target}`);
  }
  return { files, merges, notes };
}

// ---------------------------------------------------------------------------
// JSON hook merging
// ---------------------------------------------------------------------------

function isOurs(entry) {
  const cmds = [];
  if (entry && typeof entry.command === 'string') cmds.push(entry.command);
  if (entry && Array.isArray(entry.hooks)) entry.hooks.forEach(h => h && typeof h.command === 'string' && cmds.push(h.command));
  return cmds.some(c => HOOK_MARKER.test(c));
}

/** Remove our entries from a { event: [entry] } map; returns a new map without empty events. */
function stripHooks(hookMap) {
  const out = {};
  for (const [event, entries] of Object.entries(hookMap || {})) {
    const kept = (Array.isArray(entries) ? entries : []).filter(e => !isOurs(e));
    if (kept.length) out[event] = kept;
  }
  return out;
}

function mergeHooks(existing, ours) {
  const merged = stripHooks(existing);
  for (const [event, entries] of Object.entries(ours)) {
    merged[event] = [...(merged[event] || []), ...entries];
  }
  return merged;
}

function readJson(file) {
  if (!fs.existsSync(file)) return null;
  const text = read(file);
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error(`${file} is not valid JSON (${err.message}); fix it or move it aside, then re-run.`);
  }
}

function mergedConfig(merge) {
  const current = readJson(merge.dest);
  const base = current || (merge.kind === 'cursor-hooks' ? { version: 1 } : {});
  return { ...base, hooks: mergeHooks(base.hooks, merge.hooks) };
}

// ---------------------------------------------------------------------------
// Apply / uninstall
// ---------------------------------------------------------------------------

function manifestPath(home) {
  return path.join(devkitHome(home ? { DEVKIT_HOME: path.join(home, '.devkit') } : process.env), 'manifest.json');
}

function loadManifest(home) {
  try {
    return JSON.parse(read(manifestPath(home)));
  } catch {
    return { version: 1, files: {}, merges: [] };
  }
}

function saveManifest(manifest, home) {
  const p = manifestPath(home);
  fs.mkdirSync(path.dirname(p), { recursive: true, mode: 0o700 });
  fs.writeFileSync(p, `${JSON.stringify(manifest, null, 2)}\n`, { mode: 0o600 });
}

function backup(file, stamp) {
  const dest = `${file}.devkit-backup-${stamp}`;
  fs.copyFileSync(file, dest);
  return dest;
}

/**
 * Apply a plan. Returns a report { written, unchanged, skipped, backedUp, merged }.
 * dryRun computes the same report without touching the filesystem.
 */
function apply(p, { dryRun = false, force = false, home } = {}) {
  const manifest = loadManifest(home);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const report = { written: [], unchanged: [], skipped: [], backedUp: [], merged: [] };

  for (const f of p.files) {
    const exists = fs.existsSync(f.dest);
    const current = exists ? read(f.dest) : null;
    if (current === f.content) {
      report.unchanged.push(f.dest);
      if (!dryRun) manifest.files[f.dest] = sha(f.content);
      continue;
    }
    const ownedUnmodified = exists && manifest.files[f.dest] === sha(current);
    if (exists && !ownedUnmodified && !force) {
      report.skipped.push(f.dest);
      continue;
    }
    if (!dryRun) {
      if (exists && !ownedUnmodified) report.backedUp.push(backup(f.dest, stamp));
      fs.mkdirSync(path.dirname(f.dest), { recursive: true });
      fs.writeFileSync(f.dest, f.content);
      manifest.files[f.dest] = sha(f.content);
    }
    report.written.push(f.dest);
  }

  for (const m of p.merges) {
    const next = mergedConfig(m);
    const text = `${JSON.stringify(next, null, 2)}\n`;
    const exists = fs.existsSync(m.dest);
    if (exists && read(m.dest) === text) {
      report.unchanged.push(m.dest);
      continue;
    }
    if (!dryRun) {
      if (exists) report.backedUp.push(backup(m.dest, stamp));
      fs.mkdirSync(path.dirname(m.dest), { recursive: true });
      fs.writeFileSync(m.dest, text);
      if (!manifest.merges.some(x => x.dest === m.dest)) manifest.merges.push({ kind: m.kind, dest: m.dest });
    }
    report.merged.push(m.dest);
  }

  if (!dryRun) saveManifest(manifest, home);
  return report;
}

/** Remove what the manifest says we installed, leaving user-modified files in place. */
function uninstall({ dryRun = false, home, prefix } = {}) {
  const manifest = loadManifest(home);
  const report = { removed: [], kept: [], unmerged: [] };
  const inScope = p => !prefix || p.startsWith(prefix);

  for (const [file, hash] of Object.entries(manifest.files)) {
    if (!inScope(file)) continue;
    if (!fs.existsSync(file)) { delete manifest.files[file]; continue; }
    if (sha(read(file)) !== hash) { report.kept.push(file); continue; }
    if (!dryRun) {
      fs.unlinkSync(file);
      pruneEmptyDirs(path.dirname(file));
      delete manifest.files[file];
    }
    report.removed.push(file);
  }

  for (const m of manifest.merges.filter(x => inScope(x.dest))) {
    const current = readJson(m.dest);
    if (!current) continue;
    const next = { ...current, hooks: stripHooks(current.hooks) };
    if (!Object.keys(next.hooks).length) delete next.hooks;
    if (!dryRun) fs.writeFileSync(m.dest, `${JSON.stringify(next, null, 2)}\n`);
    report.unmerged.push(m.dest);
  }
  if (!dryRun) {
    manifest.merges = manifest.merges.filter(x => !inScope(x.dest));
    saveManifest(manifest, home);
  }
  return report;
}

function pruneEmptyDirs(dir) {
  let d = dir;
  for (let i = 0; i < 4; i++) {
    if (['.claude', '.cursor', '.devkit'].includes(path.basename(d)) || d === os.homedir()) return;
    try {
      if (fs.readdirSync(d).length) return;
      fs.rmdirSync(d);
      d = path.dirname(d);
    } catch {
      return;
    }
  }
}

module.exports = { REPO_ROOT, sources, plan, apply, uninstall, mergeHooks, stripHooks, isOurs, manifestPath };
