# claude-cursor-devkit

A personal, production-ready development environment for **Claude Code** and **Cursor** —
and nothing else. Rules, subagents, slash commands, skills and safety hooks are written once
and installed into both tools.

Built for my day-to-day stack: Python automation and media pipelines, TypeScript/Node
tooling, shell scripts and scheduled jobs on macOS (IST).

> Adapted from [affaan-m/ECC](https://github.com/affaan-m/ECC) (MIT). ECC targets a dozen AI
> harnesses with 300+ skills; this kit keeps the ideas that matter for one developer, drops
> every other assistant, and rewrites the hooks as a small, dependency-free, tested engine.
> See [NOTICE.md](NOTICE.md).

## Watch the explainer (3½ min)

[![One request's journey through the devkit: rules, commands, agents, skills and hooks](docs/media/devkit-explainer-poster.jpg)](https://github.com/chandan1819/claude-cursor-devkit/releases/download/v1.1.1/devkit-explainer.mp4)

One request — *"add a retry to the Bhakti uploader"* — followed from the prompt to a safe,
tested, reviewed commit: the session-start note, your rules, `/feature-dev`, the
code-architect and tdd-guide agents, the automation-pipelines skill, the hooks that block
secrets, `--no-verify` and force pushes, and how one repo installs into both tools.
The video is attached to the [v1.1.1 release](https://github.com/chandan1819/claude-cursor-devkit/releases/tag/v1.1.1).

## What's inside

| Component | Count | Claude Code | Cursor |
|---|---|---|---|
| [Rules](rules/) | 15 (common, Python, TypeScript, shell) | `~/.claude/rules/devkit/` (path-scoped) | `.cursor/rules/devkit-*.mdc` (globs / alwaysApply) |
| [Agents](agents/) | 19 | plugin or `~/.claude/agents/` | `~/.cursor/agents/` (read-only where applicable) |
| [Commands](commands/) | 18 | `/plan`, `/tdd`, `/review-code`, … | same names in `~/.cursor/commands/` |
| [Skills](skills/) | 21 | plugin or `~/.claude/skills/` | `~/.cursor/skills/` |
| [Hooks](docs/HOOKS.md) | 1 engine, 2 adapters | `hooks/hooks.json` | `~/.cursor/hooks.json` |

**Agents:** planner, architect, code-reviewer, security-reviewer, tdd-guide,
build-error-resolver, python-reviewer, typescript-reviewer, shell-reviewer,
silent-failure-hunter, pipeline-reviewer, e2e-runner, refactor-cleaner, doc-updater,
code-simplifier, code-architect, database-reviewer, performance-optimizer, docs-lookup.

**Commands:** `/plan` `/tdd` `/review-code` `/verify` `/build-fix` `/security-scan`
`/refactor-clean` `/test-coverage` `/update-docs` `/save-session` `/resume-session` `/learn`
`/commit` `/open-pr` `/init-project` `/feature-dev` `/checkpoint` `/skill-create`.

**Skills:** tdd-workflow, python-patterns, typescript-patterns, api-design, security-review,
git-workflow, verification-loop, automation-pipelines, search-first, strategic-compact,
continuous-learning, content-hash-cache-pattern, mcp-server-patterns, fastapi-patterns,
docker-patterns, deployment-patterns, postgres-patterns, e2e-testing, remotion-video-creation,
video-editing, context-budget.

**Hooks** (both tools): block `--no-verify`, force-push to protected branches, `rm -rf /`/`~`,
`curl | sh`, `chmod 777`, disk wipes; confirm `git reset --hard`, `sudo`, publishing; block
reading/printing `.env`, keys and token files; block secrets in prompts, commands and written
files; confirm edits to lint/format configs; format on edit with the project's own formatter;
flag leftover debug statements; carry session notes and lessons across sessions.

## Requirements

- macOS or Linux, **Node.js 18+** (no npm packages needed), git
- Claude Code and/or Cursor

## Install

```bash
git clone https://github.com/chandan1819/claude-cursor-devkit.git ~/code/claude-cursor-devkit
cd ~/code/claude-cursor-devkit
```

Preview first — nothing is written with `--dry-run`:

```bash
./install.sh all --dry-run
```

### Claude Code

Recommended: rules from the installer, everything else from the plugin (auto-updates).

```bash
./install.sh claude
```

Then inside Claude Code:

```text
/plugin marketplace add chandan1819/claude-cursor-devkit
/plugin install devkit@claude-cursor-devkit
```

The repository is private, so Claude Code needs your GitHub credentials (`gh auth login`)
to add the marketplace. Alternative without the plugin — copy agents, commands, skills and
merge hooks into `~/.claude/settings.json` (backed up first):

```bash
./install.sh claude --mode copy
```

### Cursor

User-level agents, commands, skills and hooks:

```bash
./install.sh cursor
```

Cursor has no user-level rule files, so install rules per project and paste
[`rules/common/profile.md`](rules/common/profile.md) into *Cursor Settings → Rules → User Rules*:

```bash
./install.sh cursor --project ~/code/my-project
```

### Per-project setup

```bash
./install.sh all --project ~/code/my-project
```

Then run `/init-project` in either tool to create `AGENTS.md` (read by both) and `CLAUDE.md`.

### Update, status, uninstall

```bash
git pull && ./install.sh all          # re-install; only changed files are rewritten
./install.sh status
./install.sh uninstall --dry-run
./install.sh uninstall                # removes only files it installed and you did not edit
```

The installer never overwrites files it did not create (use `--force`; a
`*.devkit-backup-<time>` copy is kept) and merges JSON configs instead of replacing them.

## Configure

| Variable | Default | Effect |
|---|---|---|
| `DEVKIT_HOOK_PROFILE` | `standard` | `minimal` = hard blocks only · `standard` = + confirmations, formatting, advisories · `strict` = confirmations become blocks, stop hook enforces cleanup |
| `DEVKIT_DISABLED_HOOKS` | — | comma list: `guard-shell, protect-secrets, protect-config, prompt-secrets, format-on-edit, post-edit-review, session-context, session-snapshot, stop-review` |
| `DEVKIT_HOOKS` | `1` | `0` disables all devkit hooks |
| `DEVKIT_HOME` | `~/.devkit` | where session notes, lessons and the install manifest live |

Set them in your shell profile, or for Claude Code in `~/.claude/settings.json` → `env`
(see [`settings/claude-settings.example.json`](settings/claude-settings.example.json), which
also has a sensible permission allow/ask/deny list). Optional MCP servers (docs lookup,
Playwright, GitHub) are in [`mcp/mcp.example.json`](mcp/mcp.example.json) — opt-in only.

To make it yours: edit [`rules/common/profile.md`](rules/common/profile.md), then re-run the installer.

## Daily workflow

```text
/resume-session            → pick up where you left off
/plan add retry to upload  → phased plan, wait for OK (or /feature-dev for the guided flow)
/tdd …                     → red → green → refactor
/verify                    → build, lint, types, tests, secrets — evidence table
/review-code               → code + language + security reviewers in parallel
/commit                    → Conventional Commit (never --no-verify)
/save-session · /learn     → notes and lessons for next time
```

## Develop

```bash
npm run check      # validate + tests (35 tests, node:test)
```

See [AGENTS.md](AGENTS.md) for repo conventions, [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
for how it fits together and [docs/HOOKS.md](docs/HOOKS.md) for the hook reference.

## License

MIT — see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md).
