'use strict';
/**
 * Platform-neutral hook logic shared by the Claude Code and Cursor adapters.
 *
 * Every check is a pure function: it takes plain values and returns a
 * Decision. Adapters translate host payloads into these calls and translate
 * the Decision back into the host's response format. Nothing here reads stdin,
 * writes stdout or exits the process, which keeps the logic unit-testable.
 *
 * Decision shape: { action: 'allow' | 'ask' | 'deny', reason?: string, notes?: string[] }
 */

const path = require('path');

const PROFILES = ['minimal', 'standard', 'strict'];

const ALLOW = Object.freeze({ action: 'allow' });

function decision(action, reason, notes) {
  const out = { action };
  if (reason) out.reason = reason;
  if (notes && notes.length) out.notes = notes;
  return out;
}

/** Resolve the active hook profile from the environment. Invalid values fall back to standard. */
function activeProfile(env = process.env) {
  const value = String(env.DEVKIT_HOOK_PROFILE || '').trim().toLowerCase();
  return PROFILES.includes(value) ? value : 'standard';
}

/** True when a hook is enabled for the current profile and not disabled by name. */
function hookEnabled(id, profiles, env = process.env) {
  if (String(env.DEVKIT_HOOKS || '').trim() === '0') return false;
  const disabled = String(env.DEVKIT_DISABLED_HOOKS || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
  if (disabled.includes(id)) return false;
  return profiles.includes(activeProfile(env));
}

// ---------------------------------------------------------------------------
// Shell command guard
// ---------------------------------------------------------------------------

/**
 * Rules applied to shell commands. `deny` rules block outright; `ask` rules
 * require a human confirmation (Claude Code) or are blocked with a message
 * telling the user to run the command themselves (Cursor `ask`).
 */
const SHELL_RULES = [
  {
    id: 'no-verify',
    action: 'deny',
    test: cmd => /\bgit\b[^\n;&|]*\s(commit|push|merge|rebase|am)\b[^\n;&|]*\s(--no-verify|-n\b)/.test(cmd)
      && !/\bgit\b[^\n;&|]*\spush\b[^\n;&|]*\s-n\b/.test(cmd),
    reason: 'Skipping git hooks (--no-verify) is not allowed. Fix the hook failure instead.',
  },
  {
    id: 'force-push-protected',
    action: 'deny',
    test: cmd => /\bgit\s+push\b/.test(cmd)
      && /(\s--force\b|\s-f\b|\s--force-with-lease\b|\s\+\S+)/.test(cmd)
      && /\b(main|master|production|release)\b/.test(cmd),
    reason: 'Force-pushing to a protected branch (main/master/production/release) is blocked.',
  },
  {
    id: 'rm-root',
    action: 'deny',
    test: cmd => /\brm\s+(-[a-zA-Z]*r[a-zA-Z]*f|-[a-zA-Z]*f[a-zA-Z]*r|--recursive\s+--force|--force\s+--recursive)[a-zA-Z-]*\s+(\/|~|\$HOME|\/\*|~\/\*?|\.\.?\/?)(\s|$)/.test(cmd),
    reason: 'Recursive force-delete of /, ~, $HOME, . or .. is blocked.',
  },
  {
    id: 'pipe-to-shell',
    action: 'deny',
    test: cmd => /\b(curl|wget)\b[^|\n]*\|\s*(sudo\s+)?(ba|z|da)?sh\b/.test(cmd),
    reason: 'Piping a downloaded script straight into a shell is blocked. Download it, read it, then run it.',
  },
  {
    id: 'world-writable',
    action: 'deny',
    test: cmd => /\bchmod\s+(-R\s+)?0?777\b/.test(cmd),
    reason: 'chmod 777 makes files world-writable. Use the narrowest permission that works.',
  },
  {
    id: 'disk-tools',
    action: 'deny',
    test: cmd => /\b(mkfs(\.\w+)?|diskutil\s+(erase\w*|partitionDisk)|dd\s+[^\n]*of=\/dev\/)/.test(cmd),
    reason: 'Disk formatting / raw device writes are blocked.',
  },
  {
    id: 'hard-reset',
    action: 'ask',
    test: cmd => /\bgit\s+(reset\s+--hard|clean\s+-[a-zA-Z]*f|checkout\s+--\s+\.|restore\s+(--staged\s+)?\.(\s|$))/.test(cmd),
    reason: 'This discards uncommitted work. Confirm you really want to lose local changes.',
  },
  {
    id: 'sudo',
    action: 'ask',
    test: cmd => /(^|[;&|\n]\s*)sudo\b/.test(cmd),
    reason: 'sudo runs with full system privileges. Confirm before continuing.',
  },
  {
    id: 'publish',
    action: 'ask',
    test: cmd => /\b(npm|pnpm|yarn)\s+publish\b|\btwine\s+upload\b|\buv\s+publish\b|\bgh\s+release\s+create\b/.test(cmd),
    reason: 'Publishing a package or release is outward-facing. Confirm first.',
  },
];

/** Normalize whitespace so rules can match across line continuations. */
function normalizeCommand(cmd) {
  return String(cmd || '').replace(/\\\n/g, ' ').replace(/[ \t]+/g, ' ').trim();
}

const HEREDOC_OPENER = /<<(-?)\s*(['"]?)([A-Za-z_][\w-]*)\2/g;
/** A heredoc on this line is run as shell code: given to a shell, eval, source or ssh. */
const SHELL_FED = /(^|[;&|(]\s*)(sudo\s+)?(eval|source|(ba|z|da|k)?sh)\b|\|\s*(sudo\s+)?(eval|(ba|z|da|k)?sh)\b|\bssh\b/;

/**
 * Drop heredoc bodies that are plain data (text written to a file or read by a
 * program such as python), so words inside them are not mistaken for commands.
 * Bodies fed to a shell are kept and checked like any other command.
 */
function stripHeredocData(cmd) {
  const lines = String(cmd || '').split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    out.push(line);
    const openers = [...line.matchAll(HEREDOC_OPENER)];
    if (!openers.length) continue;
    const keepBody = SHELL_FED.test(line.slice(0, openers[0].index)) || SHELL_FED.test(line);
    for (const [, dash, , word] of openers) {
      while (++i < lines.length) {
        const body = lines[i];
        if ((dash ? body.replace(/^\t+/, '') : body) === word) break;
        if (keepBody) out.push(body);
      }
    }
  }
  return out.join('\n');
}

/** True when a printing command (cat, head, …) in `cmd` is given a credential file. */
function printsSensitiveFile(cmd) {
  for (const segment of cmd.split(/[;&|\n]+/)) {
    const tokens = segment.trim().split(/\s+/).map(t => t.replace(/^['"]|['"]$/g, ''));
    const at = tokens.findIndex(t => /^(cat|less|more|head|tail|bat|base64|xxd|strings|nl)$/.test(t));
    if (at === -1) continue;
    const target = tokens.slice(at + 1).find(isSensitivePath);
    if (target) return target;
  }
  return null;
}

function checkShellCommand(rawCmd, env = process.env) {
  if (!hookEnabled('guard-shell', ['minimal', 'standard', 'strict'], env)) return ALLOW;
  const full = normalizeCommand(rawCmd);
  if (!full) return ALLOW;
  const cmd = normalizeCommand(stripHeredocData(rawCmd));

  const strict = activeProfile(env) === 'strict';
  const minimal = activeProfile(env) === 'minimal';
  const notes = [];

  for (const rule of SHELL_RULES) {
    if (!rule.test(cmd)) continue;
    if (rule.action === 'deny') return decision('deny', `[devkit:${rule.id}] ${rule.reason}`);
    if (minimal) continue;
    return decision(strict ? 'deny' : 'ask', `[devkit:${rule.id}] ${rule.reason}`);
  }

  if (hookEnabled('protect-secrets', ['minimal', 'standard', 'strict'], env)) {
    const target = printsSensitiveFile(cmd);
    if (target) {
      return decision('deny', `[devkit:protect-secrets] Printing ${path.basename(target)} would expose credentials in the transcript. Ask the user for the specific non-secret value instead.`);
    }
  }

  // secrets are looked for in the whole command, heredoc bodies included
  const secret = findSecret(full);
  if (secret) {
    return decision('deny', `[devkit:secret-in-command] The command contains what looks like a ${secret}. Load it from an environment variable or .env file instead.`);
  }

  if (!minimal && /\bgit\s+push\b/.test(cmd)) {
    notes.push('Before pushing: run tests and review `git diff origin/HEAD...` so nothing unintended ships.');
  }
  return notes.length ? decision('allow', undefined, notes) : ALLOW;
}

// ---------------------------------------------------------------------------
// Secret detection
// ---------------------------------------------------------------------------

const SECRET_PATTERNS = [
  { name: 'Anthropic API key', re: /\bsk-ant-[A-Za-z0-9_-]{20,}/ },
  { name: 'GitHub token', re: /\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}\b|\bgithub_pat_[A-Za-z0-9_]{40,}\b/ },
  { name: 'AWS access key id', re: /\b(AKIA|ASIA)[A-Z0-9]{16}\b/ },
  { name: 'Slack token', re: /\bxox[abprs]-[A-Za-z0-9-]{10,}/ },
  { name: 'Stripe live key', re: /\b(sk|rk)_live_[A-Za-z0-9]{20,}/ },
  { name: 'Google API key', re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { name: 'generic secret key', re: /\bsk-[A-Za-z0-9]{32,}\b/ },
  { name: 'private key block', re: /-----BEGIN (RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY( BLOCK)?-----/ },
  { name: 'JWT', re: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/ },
];

/** Return the name of the first secret pattern found in `text`, or null. */
function findSecret(text) {
  if (!text) return null;
  const s = String(text);
  for (const { name, re } of SECRET_PATTERNS) {
    if (re.test(s)) return name;
  }
  return null;
}

function checkPrompt(prompt, env = process.env) {
  if (!hookEnabled('prompt-secrets', ['minimal', 'standard', 'strict'], env)) return ALLOW;
  const secret = findSecret(prompt);
  if (!secret) return ALLOW;
  return decision('deny', `[devkit:prompt-secrets] Your prompt contains what looks like a ${secret}. Remove it, rotate it if it was real, and reference an environment variable instead.`);
}

// ---------------------------------------------------------------------------
// Sensitive files
// ---------------------------------------------------------------------------

const SENSITIVE_ALLOWLIST = /(^|\/)\.env\.(example|sample|template|dist|defaults)$/i;
const SENSITIVE_FILE = /(^|\/)(\.env(\.[\w.-]+)?|\.envrc|\.netrc|\.npmrc|\.pypirc|id_(rsa|dsa|ecdsa|ed25519)|credentials(\.json)?|client_secret[\w.-]*\.json|service[-_]account[\w.-]*\.json|token\.json|[\w.-]*\.(pem|key|p12|pfx|keystore|jks))$/i;
const SENSITIVE_DIR = /(^|\/)(\.ssh|\.aws|\.gnupg|\.config\/gcloud)\//;

function isSensitivePath(filePath) {
  if (!filePath) return false;
  const p = String(filePath).replace(/\\/g, '/');
  if (SENSITIVE_ALLOWLIST.test(p)) return false;
  return SENSITIVE_FILE.test(p) || SENSITIVE_DIR.test(p);
}

function checkFileRead(filePath, env = process.env) {
  if (!hookEnabled('protect-secrets', ['minimal', 'standard', 'strict'], env)) return ALLOW;
  if (!isSensitivePath(filePath)) return ALLOW;
  return decision('deny', `[devkit:protect-secrets] ${path.basename(String(filePath))} may hold credentials and is not read by the agent. Ask the user for the specific non-secret value you need, or read the .env.example instead.`);
}

const LINT_CONFIG = /(^|\/)(\.eslintrc(\.\w+)?|eslint\.config\.\w+|\.prettierrc(\.\w+)?|prettier\.config\.\w+|ruff\.toml|\.ruff\.toml|\.flake8|mypy\.ini|\.pylintrc|biome\.jsonc?|\.markdownlint\.jsonc?|\.pre-commit-config\.yaml|\.editorconfig)$/i;

function checkFileWrite(filePath, content, env = process.env) {
  const p = String(filePath || '');
  if (hookEnabled('protect-secrets', ['minimal', 'standard', 'strict'], env)) {
    if (isSensitivePath(p)) {
      return decision('deny', `[devkit:protect-secrets] Writing ${path.basename(p)} is blocked: credential files are managed by the user, not the agent.`);
    }
    const secret = findSecret(content);
    if (secret && !/(^|\/)(tests?|__tests__|fixtures?)\//.test(p.replace(/\\/g, '/'))) {
      return decision('deny', `[devkit:protect-secrets] The new content for ${path.basename(p)} contains what looks like a ${secret}. Read it from the environment instead of hardcoding it.`);
    }
  }
  if (hookEnabled('protect-config', ['standard', 'strict'], env) && LINT_CONFIG.test(p.replace(/\\/g, '/'))) {
    const reason = `[devkit:protect-config] ${path.basename(p)} is a lint/format config. Fix the code rather than loosening the rules; change the config only if the user asked for it.`;
    return decision(activeProfile(env) === 'strict' ? 'deny' : 'ask', reason);
  }
  return ALLOW;
}

// ---------------------------------------------------------------------------
// Post-edit advisories
// ---------------------------------------------------------------------------

const DEBUG_PATTERNS = {
  js: [/^\s*console\.(log|debug)\(/m, /^\s*debugger;?\s*$/m],
  py: [/^\s*breakpoint\(\)/m, /^\s*import\s+i?pdb\b/m, /^\s*i?pdb\.set_trace\(\)/m],
};

function languageOf(filePath) {
  const ext = path.extname(String(filePath || '')).toLowerCase();
  if (['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs'].includes(ext)) return 'js';
  if (['.py', '.pyi'].includes(ext)) return 'py';
  if (['.sh', '.bash', '.zsh'].includes(ext)) return 'sh';
  return null;
}

/** Advisory notes after an edit: leftover debug statements, missing strict mode in scripts. */
function reviewEditedContent(filePath, content, env = process.env) {
  if (!hookEnabled('post-edit-review', ['standard', 'strict'], env)) return [];
  const notes = [];
  const lang = languageOf(filePath);
  const text = String(content || '');
  const isTest = /(\.|_)(test|spec)\.|(^|\/)(tests?|__tests__)\//.test(String(filePath).replace(/\\/g, '/'));
  if (lang && DEBUG_PATTERNS[lang] && !isTest) {
    if (DEBUG_PATTERNS[lang].some(re => re.test(text))) {
      notes.push(`${path.basename(filePath)} contains a debug statement (console.log / debugger / breakpoint / pdb). Remove it before finishing.`);
    }
  }
  if (lang === 'sh' && text.startsWith('#!') && !/set -[a-z]*e[a-z]*u[a-z]*|set -euo pipefail/.test(text)) {
    notes.push(`${path.basename(filePath)} is a shell script without \`set -euo pipefail\`. Add it unless there is a reason not to.`);
  }
  return notes;
}

module.exports = {
  PROFILES,
  SHELL_RULES,
  SECRET_PATTERNS,
  activeProfile,
  hookEnabled,
  normalizeCommand,
  checkShellCommand,
  checkPrompt,
  checkFileRead,
  checkFileWrite,
  findSecret,
  isSensitivePath,
  reviewEditedContent,
  languageOf,
};
