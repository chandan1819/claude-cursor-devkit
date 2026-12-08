#!/usr/bin/env node
'use strict';
/**
 * Cursor hook adapter.
 *
 * Usage (from .cursor/hooks.json):  node <devkit>/scripts/hooks/cursor.js <event>
 * Events (Cursor names): beforeShellExecution, beforeMCPExecution, beforeReadFile,
 * beforeTabFileRead, beforeSubmitPrompt, afterFileEdit, sessionStart, preCompact, stop
 *
 * Cursor sends a JSON payload on stdin and reads a JSON response from stdout.
 * Blocking responses use { permission: "deny" | "ask" }. Both the snake_case
 * and camelCase message keys are emitted because Cursor versions differ.
 */

const fs = require('fs');
const core = require('../lib/hook-core');
const session = require('../lib/session');
const { formatFile } = require('../lib/format');
const { readPayload } = require('../lib/stdin');

function out(obj) {
  return { stdout: JSON.stringify(obj), exitCode: 0 };
}

const NOOP = { stdout: '', exitCode: 0 };

function permission(d, { askSupported = true } = {}) {
  let action = d.action;
  if (action === 'ask' && !askSupported) action = 'deny';
  const res = { permission: action };
  const msg = d.reason || (d.notes ? d.notes.join('\n') : '');
  if (msg) {
    res.user_message = msg;
    res.agent_message = msg;
    res.userMessage = msg;
    res.agentMessage = msg;
  }
  return out(res);
}

function workspace(payload) {
  const roots = payload.workspace_roots || payload.workspaceRoots;
  return (Array.isArray(roots) && roots[0]) || payload.cwd || process.cwd();
}

const HANDLERS = {
  beforeShellExecution(payload, env) {
    return permission(core.checkShellCommand(payload.command, env));
  },

  beforeMCPExecution(payload, env) {
    // MCP tools can read files or run commands; scan their arguments for secrets.
    const args = JSON.stringify(payload.tool_input || payload.arguments || {});
    const secret = core.findSecret(args);
    if (secret && core.hookEnabled('protect-secrets', ['minimal', 'standard', 'strict'], env)) {
      return permission({ action: 'deny', reason: `[devkit:protect-secrets] MCP call arguments contain what looks like a ${secret}.` });
    }
    return permission({ action: 'allow' });
  },

  beforeReadFile(payload, env) {
    return permission(core.checkFileRead(payload.file_path, env), { askSupported: false });
  },

  beforeTabFileRead(payload, env) {
    return permission(core.checkFileRead(payload.file_path, env), { askSupported: false });
  },

  beforeSubmitPrompt(payload, env) {
    const d = core.checkPrompt(payload.prompt, env);
    if (d.action === 'deny') return out({ continue: false, user_message: d.reason, userMessage: d.reason });
    return out({ continue: true });
  },

  afterFileEdit(payload, env) {
    const file = payload.file_path;
    if (!file) return NOOP;
    const notes = [];
    if (core.hookEnabled('format-on-edit', ['standard', 'strict'], env)) {
      const err = formatFile(file);
      if (err) notes.push(err);
    }
    let content = '';
    try { content = fs.readFileSync(file, 'utf8'); } catch { /* removed */ }
    notes.push(...core.reviewEditedContent(file, content, env));
    // afterFileEdit is observational in Cursor; notes go to the hooks output panel.
    return notes.length ? { stdout: '', exitCode: 0, stderr: notes.join('\n') } : NOOP;
  },

  sessionStart(payload, env) {
    if (!core.hookEnabled('session-context', ['standard', 'strict'], env)) return out({});
    const context = session.sessionStartContext(workspace(payload), env);
    return out(context ? { additional_context: context } : {});
  },

  preCompact(payload, env) {
    if (core.hookEnabled('session-snapshot', ['standard', 'strict'], env)) {
      const cwd = workspace(payload);
      session.appendSnapshot(cwd, 'auto snapshot before compaction', session.snapshotBody(cwd), env);
    }
    return out({});
  },

  stop(payload, env) {
    if (!core.hookEnabled('stop-review', ['standard', 'strict'], env)) return out({});
    const cwd = workspace(payload);
    const flagged = [];
    for (const file of session.changedFiles(cwd).slice(0, 200)) {
      let content = '';
      try { content = fs.readFileSync(file, 'utf8'); } catch { continue; }
      if (core.reviewEditedContent(file, content, env).some(n => n.includes('debug statement'))) flagged.push(file);
    }
    if (!flagged.length) return out({});
    const msg = `Leftover debug statements in: ${flagged.map(f => f.replace(`${cwd}/`, '')).join(', ')}`;
    const firstLoop = !payload.loop_count;
    if (core.activeProfile(env) === 'strict' && firstLoop && payload.status === 'completed') {
      return out({ followup_message: `${msg}. Remove them, then finish.` });
    }
    return { stdout: JSON.stringify({}), exitCode: 0, stderr: msg };
  },
};

/** Pure entry point used by tests: returns { stdout, exitCode, stderr? }. */
function handle(event, payload, env = process.env) {
  const fn = HANDLERS[event];
  if (!fn) return { stdout: '', exitCode: 0, stderr: `[devkit] unknown Cursor hook event: ${event}` };
  try {
    return fn(payload || {}, env);
  } catch (err) {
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

module.exports = { handle, EVENTS: Object.keys(HANDLERS) };
