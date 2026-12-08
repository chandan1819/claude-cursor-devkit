#!/usr/bin/env node
'use strict';
/**
 * Claude Code hook adapter.
 *
 * Usage (from hooks/hooks.json):  node scripts/hooks/claude.js <event>
 * Events: pre-tool, post-tool, prompt, session-start, pre-compact, stop
 *
 * Reads the Claude Code hook payload from stdin, runs the shared checks in
 * scripts/lib/hook-core.js and prints the response Claude Code expects.
 * See https://docs.claude.com/en/docs/claude-code/hooks for the protocol.
 */

const core = require('../lib/hook-core');
const session = require('../lib/session');
const { formatFile } = require('../lib/format');
const { readPayload } = require('../lib/stdin');

const fs = require('fs');

const WRITE_TOOLS = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit']);

function json(obj) {
  return { stdout: JSON.stringify(obj), exitCode: 0 };
}

const NOOP = { stdout: '', exitCode: 0 };

/** Text a write-style tool is about to put into a file. */
function incomingContent(tool, input) {
  if (tool === 'Write') return input.content || '';
  if (tool === 'Edit') return input.new_string || '';
  if (tool === 'MultiEdit') return (input.edits || []).map(e => e.new_string || '').join('\n');
  if (tool === 'NotebookEdit') return input.new_source || '';
  return '';
}

function preTool(payload, env) {
  const tool = payload.tool_name || '';
  const input = payload.tool_input || {};
  let d = { action: 'allow' };

  if (tool === 'Bash') d = core.checkShellCommand(input.command, env);
  else if (tool === 'Read') d = core.checkFileRead(input.file_path, env);
  else if (WRITE_TOOLS.has(tool)) {
    d = core.checkFileWrite(input.file_path || input.notebook_path, incomingContent(tool, input), env);
  }

  if (d.action === 'deny' || d.action === 'ask') {
    return json({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: d.action,
        permissionDecisionReason: d.reason,
      },
    });
  }
  // Never emit permissionDecision "allow": that would skip the user's own permission rules.
  if (d.notes) return json({ systemMessage: d.notes.join('\n') });
  return NOOP;
}

function postTool(payload, env) {
  const tool = payload.tool_name || '';
  if (!WRITE_TOOLS.has(tool)) return NOOP;
  const file = (payload.tool_input || {}).file_path;
  if (!file) return NOOP;

  const notes = [];
  if (core.hookEnabled('format-on-edit', ['standard', 'strict'], env)) {
    const err = formatFile(file);
    if (err) notes.push(err);
  }
  let content = '';
  try { content = fs.readFileSync(file, 'utf8'); } catch { /* deleted or binary */ }
  notes.push(...core.reviewEditedContent(file, content, env));

  if (!notes.length) return NOOP;
  return json({
    hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: notes.join('\n') },
  });
}

function prompt(payload, env) {
  const d = core.checkPrompt(payload.prompt, env);
  if (d.action === 'deny') return json({ decision: 'block', reason: d.reason });
  return NOOP;
}

function sessionStart(payload, env) {
  if (!core.hookEnabled('session-context', ['standard', 'strict'], env)) return NOOP;
  const context = session.sessionStartContext(payload.cwd || process.cwd(), env);
  if (!context) return NOOP;
  return json({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: context } });
}

function preCompact(payload, env) {
  if (!core.hookEnabled('session-snapshot', ['standard', 'strict'], env)) return NOOP;
  const cwd = payload.cwd || process.cwd();
  session.appendSnapshot(cwd, `auto snapshot before ${payload.trigger || 'compact'}`, session.snapshotBody(cwd), env);
  return NOOP;
}

function stop(payload, env) {
  if (!core.hookEnabled('stop-review', ['standard', 'strict'], env)) return NOOP;
  const cwd = payload.cwd || process.cwd();
  const flagged = [];
  for (const file of session.changedFiles(cwd).slice(0, 200)) {
    let content = '';
    try { content = fs.readFileSync(file, 'utf8'); } catch { continue; }
    if (core.reviewEditedContent(file, content, env).some(n => n.includes('debug statement'))) flagged.push(file);
  }
  if (!flagged.length) return NOOP;
  const msg = `Leftover debug statements in: ${flagged.map(f => f.replace(cwd + '/', '')).join(', ')}`;
  // Block once in strict mode so the agent cleans up; stop_hook_active prevents a loop.
  if (core.activeProfile(env) === 'strict' && !payload.stop_hook_active) {
    return json({ decision: 'block', reason: `${msg}. Remove them, then finish.` });
  }
  return json({ systemMessage: msg });
}

const HANDLERS = {
  'pre-tool': preTool,
  'post-tool': postTool,
  prompt,
  'session-start': sessionStart,
  'pre-compact': preCompact,
  stop,
};

/** Pure entry point used by tests: returns { stdout, exitCode }. */
function handle(event, payload, env = process.env) {
  const fn = HANDLERS[event];
  if (!fn) return { stdout: '', exitCode: 0, stderr: `[devkit] unknown hook event: ${event}` };
  try {
    return fn(payload || {}, env);
  } catch (err) {
    // Hooks fail open: a bug in an advisory hook must never wedge the session.
    return { stdout: '', exitCode: 0, stderr: `[devkit] ${event} hook error: ${err.message}` };
  }
}

if (require.main === module) {
  const event = process.argv[2];
  readPayload().then(({ payload, error }) => {
    if (error) process.stderr.write(`[devkit] ${error}; skipping ${event} checks\n`);
    const res = handle(event, payload);
    if (res.stderr) process.stderr.write(`${res.stderr}\n`);
    if (res.stdout) process.stdout.write(res.stdout);
    process.exit(res.exitCode);
  });
}

module.exports = { handle, incomingContent };
