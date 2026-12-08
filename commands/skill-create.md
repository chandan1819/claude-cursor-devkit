---
description: Generate a project skill (SKILL.md) from this repository's git history and code conventions, installable in both Claude Code and Cursor.
argument-hint: "[--commits N] [--name skill-name]"
---
Create a skill that teaches this repository's conventions. Options: **$ARGUMENTS**
(defaults: last 200 commits; name = `<repo-folder-name>-patterns`, lowercased, non-alphanumerics → `-`).

1. **Check for duplicates** — existing skills in `~/.claude/skills`, `~/.cursor/skills`,
   `.claude/skills`, `.cursor/skills` and the devkit repo. Extend instead of duplicating.
2. **Gather evidence** (read-only):
   ```bash
   git log -n 200 --pretty=format:'%h|%ad|%s' --date=short
   git log -n 200 --name-only --pretty=format: | sort | uniq -c | sort -rn | head -30
   ```
   plus the manifest files, test layout, lint config, CI workflow and 2–3 representative modules.
3. **Extract patterns** with evidence for each: commit message conventions, files that change
   together (e.g. "new step = module + test + config entry"), architecture/layering, naming,
   error handling, testing style, scripts/commands used to run things.
4. **Write `SKILL.md`**:
   ```
   ---
   name: <skill-name>
   description: <what it covers + when to use it, ≤ 2 sentences with trigger words>
   ---
   # <Title>
   ## When to use
   ## Conventions        (each with a short example from the repo, path cited)
   ## Recipes            (e.g. "add a new pipeline step": files to touch, in order)
   ## Commands
   ## Don'ts
   ```
   No secrets, personal data or long code dumps; under ~200 lines.
5. **Show it and ask where to save**: this project (`.claude/skills/<name>/` and
   `.cursor/skills/<name>/`) or the devkit repo `skills/<name>/` (then `npm run check` and
   re-run the installer).
