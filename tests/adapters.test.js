'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const claude = require('../scripts/hooks/claude');
const cursor = require('../scripts/hooks/cursor');

const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'devkit-home-'));
const env = { DEVKIT_HOOK_PROFILE: 'standard', DEVKIT_HOME: tmpHome };
const parse = res => (res.stdout ? JSON.parse(res.stdout) : null);

test('claude pre-tool denies dangerous bash with PreToolUse JSON', () => {
  const out = parse(claude.handle('pre-tool', { tool_name: 'Bash', tool_input: { command: 'git push --force origin main' } }, env));
  assert.equal(out.hookSpecificOutput.hookEventName, 'PreToolUse');
  assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
  assert.match(out.hookSpecificOutput.permissionDecisionReason, /force-push/);
});

test('claude pre-tool never emits an explicit allow', () => {
  const res = claude.handle('pre-tool', { tool_name: 'Bash', tool_input: { command: 'ls -la' } }, env);
  assert.equal(res.stdout, '');
  const push = parse(claude.handle('pre-tool', { tool_name: 'Bash', tool_input: { command: 'git push origin feat/x' } }, env));
  assert.ok(push.systemMessage);
  assert.equal(push.hookSpecificOutput, undefined);
});

test('claude pre-tool covers Read and write tools', () => {
  const read = parse(claude.handle('pre-tool', { tool_name: 'Read', tool_input: { file_path: '/p/.env' } }, env));
  assert.equal(read.hookSpecificOutput.permissionDecision, 'deny');
  const multi = parse(claude.handle('pre-tool', {
    tool_name: 'MultiEdit',
    tool_input: { file_path: 'src/a.py', edits: [{ new_string: 'ok' }, { new_string: 'K = "AKIAABCDEFGHIJKLMNOP"' }] },
  }, env));
  assert.equal(multi.hookSpecificOutput.permissionDecision, 'deny');
  const cfg = parse(claude.handle('pre-tool', { tool_name: 'Edit', tool_input: { file_path: '.prettierrc', new_string: '{}' } }, env));
  assert.equal(cfg.hookSpecificOutput.permissionDecision, 'ask');
});

test('claude prompt hook blocks secrets', () => {
  const out = parse(claude.handle('prompt', { prompt: 'here is my key sk-ant-api03-abcdefghijklmnopqrstuvwxyz' }, env));
  assert.equal(out.decision, 'block');
  assert.equal(claude.handle('prompt', { prompt: 'hello' }, env).stdout, '');
});

test('claude post-tool reports debug statements as additionalContext', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'devkit-post-'));
  const file = path.join(dir, 'a.js');
  fs.writeFileSync(file, 'console.log("x");\n');
  const out = parse(claude.handle('post-tool', { tool_name: 'Write', tool_input: { file_path: file } }, env));
  assert.equal(out.hookSpecificOutput.hookEventName, 'PostToolUse');
  assert.match(out.hookSpecificOutput.additionalContext, /debug statement/);
});

test('session snapshot round-trip (pre-compact then session-start)', () => {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'devkit-repo-'));
  spawnSync('git', ['init', '-q', '-b', 'feat/demo'], { cwd: repo });
  claude.handle('pre-compact', { cwd: repo, trigger: 'auto' }, env);
  const out = parse(claude.handle('session-start', { cwd: repo }, env));
  assert.match(out.hookSpecificOutput.additionalContext, /Previous session notes/);
  assert.match(out.hookSpecificOutput.additionalContext, /feat\/demo/);
});

test('claude stop blocks once in strict mode, never loops', () => {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'devkit-stop-'));
  spawnSync('git', ['init', '-q'], { cwd: repo });
  fs.writeFileSync(path.join(repo, 'x.py'), 'breakpoint()\n');
  const strict = { ...env, DEVKIT_HOOK_PROFILE: 'strict' };
  assert.equal(parse(claude.handle('stop', { cwd: repo }, strict)).decision, 'block');
  assert.equal(parse(claude.handle('stop', { cwd: repo, stop_hook_active: true }, strict)).decision, undefined);
  assert.ok(parse(claude.handle('stop', { cwd: repo }, env)).systemMessage);
});

test('unknown events and handler errors fail open', () => {
  assert.equal(claude.handle('nope', {}, env).exitCode, 0);
  assert.equal(cursor.handle('nope', {}, env).exitCode, 0);
});

test('cursor shell, read and prompt responses', () => {
  const sh = parse(cursor.handle('beforeShellExecution', { command: 'chmod 777 x' }, env));
  assert.equal(sh.permission, 'deny');
  assert.ok(sh.user_message && sh.agent_message && sh.userMessage);
  assert.equal(parse(cursor.handle('beforeShellExecution', { command: 'git reset --hard' }, env)).permission, 'ask');
  assert.equal(parse(cursor.handle('beforeShellExecution', { command: 'ls' }, env)).permission, 'allow');
  assert.equal(parse(cursor.handle('beforeReadFile', { file_path: 'a/.env' }, env)).permission, 'deny');
  assert.equal(parse(cursor.handle('beforeTabFileRead', { file_path: 'a/b.ts' }, env)).permission, 'allow');
  assert.equal(parse(cursor.handle('beforeSubmitPrompt', { prompt: 'ghp_abcdefghijklmnopqrstuvwxyz0123456789' }, env)).continue, false);
  assert.equal(parse(cursor.handle('beforeSubmitPrompt', { prompt: 'hi' }, env)).continue, true);
  assert.equal(parse(cursor.handle('beforeMCPExecution', { tool_input: { token: 'AKIAABCDEFGHIJKLMNOP' } }, env)).permission, 'deny');
});

test('cursor ask on read hooks degrades to deny', () => {
  // Reads have no "ask" in Cursor; sensitive reads must still be blocked.
  const r = parse(cursor.handle('beforeReadFile', { file_path: '/x/id_rsa' }, env));
  assert.equal(r.permission, 'deny');
});

test('adapters work end-to-end over stdin', () => {
  const run = (script, event, payload) => spawnSync(process.execPath, [script, event], {
    input: JSON.stringify(payload), encoding: 'utf8', env: { ...process.env, ...env },
  });
  const c = run(path.join(__dirname, '..', 'scripts/hooks/claude.js'), 'pre-tool', { tool_name: 'Bash', tool_input: { command: 'rm -rf ~' } });
  assert.equal(c.status, 0);
  assert.equal(JSON.parse(c.stdout).hookSpecificOutput.permissionDecision, 'deny');
  const bad = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts/hooks/claude.js'), 'pre-tool'], { input: '{not json', encoding: 'utf8' });
  assert.equal(bad.status, 0);
  assert.match(bad.stderr, /invalid JSON/);
});
