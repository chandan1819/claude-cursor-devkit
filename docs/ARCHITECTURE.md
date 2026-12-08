# Architecture

```
            ┌──────────────── single source of truth ────────────────┐
            │ rules/  agents/  commands/  skills/  scripts/lib/hook-core.js │
            └───────────────┬───────────────────────────┬────────────┘
                            │                           │
        scripts/lib/render.js + installer.js            │
             │                          │               │
   Claude Code                     Cursor               │
   ~/.claude/rules/devkit/*.md     .cursor/rules/*.mdc   │
   plugin: agents/commands/        ~/.cursor/{agents,    │
   skills/hooks (or --mode copy)   commands,skills}      │
   hooks/hooks.json ──► scripts/hooks/claude.js ──┐      │
   ~/.cursor/hooks.json ─► scripts/hooks/cursor.js ┴─► hook-core.js (pure decisions)
                                                   └─► session.js (~/.devkit notes) · format.js
```

## Rendering

| Source | Claude Code | Cursor |
|---|---|---|
| rule `paths:` list | kept (path-scoped rule) | `globs:` + `alwaysApply: false` |
| rule without `paths` | always loaded | `alwaysApply: true` |
| agent `tools:` | kept | `readonly: true` when no Write/Edit tool; `model: inherit` |
| command `$ARGUMENTS` | kept | replaced by "the text typed after the command" |
| skill folder | copied as-is | copied as-is |
| `${CLAUDE_PLUGIN_ROOT}` | resolved by Claude (plugin) or installer (copy) | `__DEVKIT_ROOT__` resolved by installer |

Hooks point at this checkout, so keep the repo where you cloned it (or re-run the installer
after moving it).

## Installer guarantees

- Plan → apply; `--dry-run` reports the same plan without writing.
- `~/.devkit/manifest.json` records a SHA-256 per installed file; files you edit afterwards
  are never overwritten or uninstalled.
- JSON configs are merged: only entries running `scripts/hooks/{claude,cursor}.js` are
  added/removed; the previous file is backed up.
