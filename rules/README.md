# Rules

Always-on guidance, written once and installed into both tools:

| Source | Claude Code | Cursor |
|---|---|---|
| `rules/<lang>/<name>.md` | `~/.claude/rules/devkit/<lang>/<name>.md` (or `./.claude/rules/devkit/`) | `.cursor/rules/devkit-<lang>-<name>.mdc` |

Frontmatter:

- `description` — one line, shown to the model when deciding relevance.
- `paths` — optional glob list. Claude Code loads the rule only for matching files; the
  Cursor build turns it into `globs` with `alwaysApply: false`. Rules without `paths` are
  always applied.

`common/` applies everywhere; language folders extend it. Edit `common/profile.md` to change
personal details and preferences.
