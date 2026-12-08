---
description: Create a Conventional Commit for the current changes after checks pass.
argument-hint: "[optional scope or message hint]"
---
1. If on `main`/`master`, propose a branch name (`feat/…`, `fix/…`) and create it.
2. Show `git status` and `git diff --stat`; make sure no secrets, `.env`, build output or
   media renders are staged. Stage only files that belong to this change.
3. Run the quick checks from `/verify quick` for the changed files; stop if they fail.
4. Write a Conventional Commit message (`type(scope): summary` ≤ 72 chars + body with the
   why), using **$ARGUMENTS** as a hint, and commit. Never use `--no-verify`.
5. Do not push unless I ask.
