---
description: Bootstrap a project for Claude Code and Cursor - CLAUDE.md, AGENTS.md, .gitignore checks and language rules.
argument-hint: "[short project description]"
---
Set up this repository for Claude Code and Cursor. Project: **$ARGUMENTS**

1. Inspect the repo: languages, package manager, test runner, lint/format config, entry points,
   how to run it.
2. Create (or update without clobbering existing content):
   - `AGENTS.md` — project overview, setup, run/test/lint commands, layout, conventions,
     do/don't list (Cursor and Claude Code both read it);
   - `CLAUDE.md` — a one-line `@AGENTS.md` import plus anything Claude-specific.
   Use the templates in the devkit repo `templates/` as the starting point.
3. Ensure `.gitignore` covers `.env`, `.env.*` (but not `.env.example`), `.venv/`,
   `node_modules/`, build output, `.DS_Store`, large media outputs.
4. If `.env` exists but `.env.example` does not, create `.env.example` with variable
   **names only**.
5. Show the diff and ask before committing.
