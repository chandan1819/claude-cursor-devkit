---
name: continuous-learning
description: Capture lessons from sessions into ~/.devkit/lessons.md or project rules so Claude Code and Cursor stop repeating mistakes. Use at the end of a session, after a hard-won fix, or when the user corrects the same thing twice.
---
# Continuous Learning

Where lessons go:

| Kind | Destination | Loaded by |
|---|---|---|
| Cross-project habit or gotcha | `~/.devkit/lessons.md` | session-start hook (both tools) |
| Project convention | project `AGENTS.md` (Cursor + Claude) or `CLAUDE.md` | both tools |
| Rule that should be enforced | `rules/<lang>/*.md` in the devkit repo, then re-install | both tools |
| Mechanical check | a hook in `scripts/lib/hook-core.js` | both tools |

Good lesson: specific, actionable, includes *why*, one or two lines, dated.
Bad lesson: vague ("be careful"), derivable from code, contains secrets or personal data.

Prune: when `lessons.md` passes ~100 lines, merge duplicates and move stable ones into rules.
