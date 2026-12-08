#!/usr/bin/env node
'use strict';
/**
 * Repository validator (run in CI and before commits):
 *  - every agent/command/skill/rule has valid frontmatter with the required keys
 *  - agent and skill names match their file/folder names
 *  - JSON configs parse and hook commands point at scripts that exist
 *  - the Cursor rendering of every source file succeeds
 *  - no references to AI tools other than Claude Code and Cursor slip back in
 *  - no secrets in tracked content
 */

const fs = require('fs');
const path = require('path');
const fm = require('./lib/frontmatter');
const render = require('./lib/render');
const { sources, REPO_ROOT } = require('./lib/installer');
const { findSecret } = require('./lib/hook-core');

const errors = [];
const err = (file, msg) => errors.push(`${path.relative(REPO_ROOT, file)}: ${msg}`);

const AGENT_MODELS = ['sonnet', 'opus', 'haiku', 'inherit'];
const KNOWN_TOOLS = ['Read', 'Write', 'Edit', 'MultiEdit', 'Bash', 'Grep', 'Glob', 'WebFetch', 'WebSearch', 'NotebookEdit', 'Task', 'TodoWrite'];
// Other assistants this repo deliberately does not support.
const FOREIGN_TOOLS = /\b(codex|gemini[- ]cli|\.gemini\/|copilot|windsurf|opencode|kiro|codebuddy|antigravity|qwen[- ]code|trae|zed\s+agent|aider|cline|roo[- ]code)\b/i;

function parseOrFail(file) {
  try {
    const parsed = fm.parse(fs.readFileSync(file, 'utf8'));
    if (!parsed.hasFrontmatter) err(file, 'missing frontmatter');
    return parsed;
  } catch (e) {
    err(file, e.message);
    return { data: {}, body: '' };
  }
}

function requireKeys(file, data, keys) {
  for (const k of keys) {
    if (!data[k] || (typeof data[k] === 'string' && !data[k].trim())) err(file, `missing "${k}"`);
  }
}

const src = sources();

for (const a of src.agents) {
  const { data, body } = parseOrFail(a.file);
  requireKeys(a.file, data, ['name', 'description', 'tools', 'model']);
  if (data.name && data.name !== a.name) err(a.file, `name "${data.name}" does not match file name "${a.name}"`);
  if (data.model && !AGENT_MODELS.includes(data.model)) err(a.file, `model must be one of ${AGENT_MODELS.join(', ')}`);
  String(data.tools || '').split(',').map(s => s.trim()).filter(Boolean).forEach(t => {
    if (!KNOWN_TOOLS.includes(t)) err(a.file, `unknown tool "${t}"`);
  });
  if (body.trim().length < 200) err(a.file, 'body is too short to be a useful agent prompt');
  render.cursorAgent(fs.readFileSync(a.file, 'utf8'));
}

for (const c of src.commands) {
  const { data, body } = parseOrFail(c.file);
  requireKeys(c.file, data, ['description']);
  if (!body.trim()) err(c.file, 'empty command body');
  if (/\$ARGUMENTS/.test(render.cursorCommand(c.name, fs.readFileSync(c.file, 'utf8')))) err(c.file, 'Cursor rendering still contains $ARGUMENTS');
}

for (const s of src.skills) {
  const file = path.join(s.dir, 'SKILL.md');
  const { data } = parseOrFail(file);
  requireKeys(file, data, ['name', 'description']);
  if (data.name && data.name !== s.name) err(file, `name "${data.name}" does not match folder "${s.name}"`);
  if (data.description && data.description.length > 1024) err(file, 'description longer than 1024 characters');
}

for (const r of src.rules) {
  const { data } = parseOrFail(r.file);
  requireKeys(r.file, data, ['description']);
  if (data.paths !== undefined && (!Array.isArray(data.paths) || !data.paths.length)) err(r.file, '"paths" must be a non-empty list');
  const mdc = fm.parse(render.cursorRule(fs.readFileSync(r.file, 'utf8')));
  if (mdc.data.alwaysApply === undefined) err(r.file, 'Cursor rendering lost alwaysApply');
}

// JSON configs and hook script references
const jsonFiles = [
  '.claude-plugin/plugin.json',
  '.claude-plugin/marketplace.json',
  'hooks/hooks.json',
  'hooks/cursor-hooks.template.json',
  'settings/claude-settings.example.json',
  'mcp/mcp.example.json',
  'package.json',
];
for (const rel of jsonFiles) {
  const file = path.join(REPO_ROOT, rel);
  if (!fs.existsSync(file)) { err(file, 'missing'); continue; }
  let json;
  try { json = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { err(file, `invalid JSON: ${e.message}`); continue; }
  if (rel.startsWith('hooks/')) {
    const text = JSON.stringify(json);
    for (const m of text.matchAll(/(?:\$\{CLAUDE_PLUGIN_ROOT\}|__DEVKIT_ROOT__)\/([\w./-]+\.js)/g)) {
      if (!fs.existsSync(path.join(REPO_ROOT, m[1]))) err(file, `hook script not found: ${m[1]}`);
    }
  }
}

const pluginVersion = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, '.claude-plugin/plugin.json'), 'utf8')).version;
const pkgVersion = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')).version;
if (pluginVersion !== pkgVersion) err(path.join(REPO_ROOT, 'package.json'), `version ${pkgVersion} differs from plugin.json ${pluginVersion}`);

// Content sweep: secrets and foreign-assistant references
const SKIP_DIRS = new Set(['.git', 'node_modules', 'tests']);
const SCAN_EXT = /\.(md|mdc|json|js|sh|ya?ml|txt)$/;
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) { walk(abs); continue; }
    if (!SCAN_EXT.test(entry.name)) continue;
    const rel = path.relative(REPO_ROOT, abs);
    const text = fs.readFileSync(abs, 'utf8');
    const secret = findSecret(text);
    if (secret && rel !== 'scripts/lib/hook-core.js') err(abs, `contains what looks like a ${secret}`);
    if (rel !== 'scripts/validate.js' && FOREIGN_TOOLS.test(text)) err(abs, `mentions an unsupported AI tool: "${text.match(FOREIGN_TOOLS)[0]}"`);
  }
})(REPO_ROOT);

const counts = `${src.agents.length} agents, ${src.commands.length} commands, ${src.skills.length} skills, ${src.rules.length} rules`;
if (errors.length) {
  console.error(`✗ ${errors.length} problem(s) (${counts}):`);
  errors.forEach(e => console.error(`  - ${e}`));
  process.exit(1);
}
console.log(`✓ valid: ${counts}`);
