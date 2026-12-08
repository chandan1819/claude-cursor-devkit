'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const installer = require('../scripts/lib/installer');
const fm = require('../scripts/lib/frontmatter');

const mkHome = () => fs.mkdtempSync(path.join(os.tmpdir(), 'devkit-install-'));

test('claude plugin mode installs only rules', () => {
  const home = mkHome();
  const p = installer.plan({ target: 'claude', scope: 'user', mode: 'plugin', home });
  assert.ok(p.files.length > 0);
  assert.ok(p.files.every(f => f.dest.startsWith(path.join(home, '.claude', 'rules', 'devkit'))));
  assert.equal(p.merges.length, 0);
});

test('claude copy mode installs everything and merges hooks without clobbering', () => {
  const home = mkHome();
  const settings = path.join(home, '.claude', 'settings.json');
  fs.mkdirSync(path.dirname(settings), { recursive: true });
  const userHook = { matcher: 'Bash', hooks: [{ type: 'command', command: 'echo mine' }] };
  fs.writeFileSync(settings, JSON.stringify({ theme: 'light', hooks: { PreToolUse: [userHook] } }));

  const p = installer.plan({ target: 'claude', scope: 'user', mode: 'copy', home });
  const r = installer.apply(p, { home });
  assert.ok(r.written.length > 30);
  assert.equal(r.backedUp.length, 1);

  const merged = JSON.parse(fs.readFileSync(settings, 'utf8'));
  assert.equal(merged.theme, 'light');
  assert.deepEqual(merged.hooks.PreToolUse[0], userHook);
  assert.ok(merged.hooks.PreToolUse.some(installer.isOurs));
  assert.ok(!JSON.stringify(merged).includes('${CLAUDE_PLUGIN_ROOT}'), 'plugin placeholder resolved to an absolute path');
  assert.ok(fs.existsSync(path.join(home, '.claude', 'agents', 'planner.md')));
  assert.ok(fs.existsSync(path.join(home, '.claude', 'skills', 'tdd-workflow', 'SKILL.md')));

  // Idempotent: second run changes nothing and does not duplicate hooks.
  const again = installer.apply(installer.plan({ target: 'claude', scope: 'user', mode: 'copy', home }), { home });
  assert.equal(again.written.length, 0);
  const twice = JSON.parse(fs.readFileSync(settings, 'utf8'));
  assert.equal(twice.hooks.PreToolUse.filter(installer.isOurs).length, 1);
});

test('existing user files are skipped unless forced, and backed up when forced', () => {
  const home = mkHome();
  const mine = path.join(home, '.claude', 'agents', 'planner.md');
  fs.mkdirSync(path.dirname(mine), { recursive: true });
  fs.writeFileSync(mine, 'my own planner');
  const p = installer.plan({ target: 'claude', scope: 'user', mode: 'copy', home, with: ['agents'] });
  assert.ok(installer.apply(p, { home }).skipped.includes(mine));
  assert.equal(fs.readFileSync(mine, 'utf8'), 'my own planner');
  const forced = installer.apply(p, { home, force: true });
  assert.ok(forced.written.includes(mine));
  assert.equal(forced.backedUp.length, 1);
});

test('dry run writes nothing', () => {
  const home = mkHome();
  const r = installer.apply(installer.plan({ target: 'cursor', scope: 'user', home }), { home, dryRun: true });
  assert.ok(r.written.length > 0);
  assert.ok(!fs.existsSync(path.join(home, '.cursor')));
  assert.ok(!fs.existsSync(path.join(home, '.devkit')));
});

test('cursor project install renders .mdc rules, commands, agents and hooks', () => {
  const home = mkHome();
  const project = fs.mkdtempSync(path.join(os.tmpdir(), 'devkit-proj-'));
  installer.apply(installer.plan({ target: 'cursor', scope: 'project', project, home }), { home });

  const rule = fs.readFileSync(path.join(project, '.cursor', 'rules', 'devkit-python-coding-style.mdc'), 'utf8');
  const parsed = fm.parse(rule);
  assert.equal(parsed.data.alwaysApply, 'false');
  assert.match(parsed.data.globs, /\*\*\/\*\.py/);
  const common = fm.parse(fs.readFileSync(path.join(project, '.cursor', 'rules', 'devkit-common-security.mdc'), 'utf8'));
  assert.equal(common.data.alwaysApply, 'true');

  const cmd = fs.readFileSync(path.join(project, '.cursor', 'commands', 'plan.md'), 'utf8');
  assert.ok(!cmd.startsWith('---') && !cmd.includes('$ARGUMENTS'));

  const agent = fm.parse(fs.readFileSync(path.join(project, '.cursor', 'agents', 'code-reviewer.md'), 'utf8'));
  assert.equal(agent.data.readonly, 'true');
  assert.equal(agent.data.model, 'inherit');

  const hooks = JSON.parse(fs.readFileSync(path.join(project, '.cursor', 'hooks.json'), 'utf8'));
  assert.equal(hooks.version, 1);
  assert.match(hooks.hooks.beforeShellExecution[0].command, /scripts\/hooks\/cursor\.js" beforeShellExecution$/);
});

test('uninstall removes untouched files, keeps edited ones, strips only our hooks', () => {
  const home = mkHome();
  const hooksFile = path.join(home, '.cursor', 'hooks.json');
  fs.mkdirSync(path.dirname(hooksFile), { recursive: true });
  fs.writeFileSync(hooksFile, JSON.stringify({ version: 1, hooks: { stop: [{ command: 'say done' }] } }));
  installer.apply(installer.plan({ target: 'cursor', scope: 'user', home }), { home });

  const edited = path.join(home, '.cursor', 'commands', 'plan.md');
  fs.appendFileSync(edited, '\nmy tweak\n');
  const r = installer.uninstall({ home });
  assert.ok(r.kept.includes(edited));
  assert.ok(fs.existsSync(edited));
  assert.ok(!fs.existsSync(path.join(home, '.cursor', 'commands', 'tdd.md')));
  const hooks = JSON.parse(fs.readFileSync(hooksFile, 'utf8'));
  assert.deepEqual(hooks.hooks, { stop: [{ command: 'say done' }] });
});

test('invalid existing JSON config aborts with a clear error', () => {
  const home = mkHome();
  const settings = path.join(home, '.claude', 'settings.json');
  fs.mkdirSync(path.dirname(settings), { recursive: true });
  fs.writeFileSync(settings, '{ broken');
  const p = installer.plan({ target: 'claude', scope: 'user', mode: 'copy', home, with: ['hooks'] });
  assert.throws(() => installer.apply(p, { home }), /not valid JSON/);
  assert.equal(fs.readFileSync(settings, 'utf8'), '{ broken');
});
