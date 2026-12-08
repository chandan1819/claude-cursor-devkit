# claude-cursor-devkit — contributor guide for agents

This repository is a personal development environment for **Claude Code and Cursor only**.
One source of truth (`rules/`, `agents/`, `commands/`, `skills/`, `scripts/lib/hook-core.js`)
is rendered into each tool's format by `scripts/install.js`.

## Commands

| Task | Command |
|---|---|
| Validate content and configs | `npm run validate` |
| Run tests | `npm test` |
| Both (pre-commit) | `npm run check` |
| Preview an install | `node scripts/install.js all --dry-run` |

Node ≥ 18, **no npm dependencies** — keep it that way (hooks must start fast and work offline).

## Layout

- `agents/*.md` — subagents (frontmatter: `name`, `description`, `tools`, `model`). Name = file name.
- `commands/*.md` — slash commands (frontmatter: `description`, optional `argument-hint`; use `$ARGUMENTS`).
- `skills/<name>/SKILL.md` — skills (frontmatter: `name` = folder, `description` ≤ 1024 chars).
- `rules/<group>/*.md` — rules (frontmatter: `description`, optional `paths` glob list).
- `hooks/hooks.json` — Claude Code plugin hooks; `hooks/cursor-hooks.template.json` — Cursor hooks.
- `scripts/lib/hook-core.js` — all hook decisions (pure functions); `scripts/hooks/{claude,cursor}.js` — adapters.
- `scripts/lib/installer.js` — plan/apply/uninstall with manifest and backups.

## Rules for changes

- Add or change hook behaviour in `hook-core.js` with a test in `tests/hook-core.test.js`; both
  tools pick it up automatically.
- Hooks fail open on internal errors but must never emit an explicit "allow" to Claude Code.
- Do not add support files, configs or docs for other AI coding assistants; the validator
  rejects them.
- Bump `version` in both `package.json` and `.claude-plugin/plugin.json` (+ marketplace) and
  add a `CHANGELOG.md` entry for user-visible changes.
