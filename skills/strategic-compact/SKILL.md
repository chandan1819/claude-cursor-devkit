---
name: strategic-compact
description: Manage long sessions - when to save notes, compact or start fresh, and how to keep the important context. Use during long multi-phase tasks or when context is getting large.
---
# Strategic Compaction

- Compact at **phase boundaries** (after research, after a plan is approved, after a feature
  lands), not mid-edit.
- Before compacting: run `/save-session` so goal, decisions, state and next steps survive.
  The pre-compact hook also writes an automatic git snapshot to `~/.devkit/sessions/`.
- After compacting or in a new session: `/resume-session`.
- Start a fresh session instead when switching to an unrelated task.
- Keep context lean: search before reading, read line ranges, delegate wide searches and
  log reading to subagents and keep only their conclusions.
