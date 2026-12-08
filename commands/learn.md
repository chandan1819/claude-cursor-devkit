---
description: Extract reusable lessons from this session into ~/.devkit/lessons.md (or a project rule).
argument-hint: "[topic]"
---
Review this session for lessons worth keeping, focused on **$ARGUMENTS** if given:
non-obvious fixes, gotchas of a library/API, project conventions I corrected you on,
commands that worked.

For each candidate, write one entry:

```
- <YYYY-MM-DD> [<project or "general">] <lesson in one or two sentences>. Why: <reason>.
```

Show the entries and ask where each goes: `~/.devkit/lessons.md` (cross-project, loaded at
session start), the project's `CLAUDE.md`/`AGENTS.md`, or discard. Skip anything already
documented, anything derivable from the code, and anything containing secrets or personal data.
