---
description: Git, commit and pull request conventions.
---
# Git Workflow

- Never commit directly to `main`/`master`: create a branch (`feat/…`, `fix/…`, `chore/…`).
- **Conventional Commits:** `<type>(<scope>): <summary>` with types
  `feat fix refactor perf docs test chore ci build revert`. Summary in imperative mood,
  ≤ 72 chars; body explains *why*.
- Small, focused commits. Do not mix formatting churn with behaviour changes.
- Never use `--no-verify`, never force-push shared branches, never rewrite published history.
- Commit or push only when I ask. Before pushing: tests pass, `git diff` reviewed, no secrets,
  no stray files (`.DS_Store`, build output, media renders, `.env`).
- Large binaries (videos, audio, model weights) stay out of git; use `.gitignore`.

## Pull requests

- Title in Conventional Commit form. Body: what changed, why, how it was tested, risks.
- Review the full diff (`git diff main...HEAD`), not just the last commit.
- Keep PRs reviewable (< ~400 changed lines where possible); split otherwise.
