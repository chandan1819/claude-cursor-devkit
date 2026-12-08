---
description: Run the full quality gate - build, types, lint, tests, coverage, secrets and debug-statement checks - and report pass/fail with evidence.
argument-hint: "[quick|full]"
---
Run the verification loop (`verification-loop` skill), mode: **$ARGUMENTS** (default `full`).

Detect the stack from the repo, then run only what exists, in order, stopping to fix
blocking failures:

1. **Install state** — lockfile present and in sync (`uv sync --frozen` / `npm ci --dry-run`).
2. **Build / compile** — `tsc --noEmit`, `npm run build`, `python -m compileall -q <pkg>`.
3. **Lint & format** — `ruff check`, `ruff format --check`, `eslint`, `prettier --check`, `shellcheck`.
4. **Types** — `mypy` / `pyright` if configured.
5. **Tests** — full suite; in `full` mode with coverage.
6. **Secrets & hygiene** — `git diff` scanned for keys/tokens, `.env` not staged, no
   `console.log` / `print` debugging / `breakpoint()` left in changed files.
7. **Security** (full mode) — `pip-audit` / `npm audit --omit=dev` if available.

Report a table: check · command · PASS/FAIL/SKIPPED (why) · key output line. Overall
**READY** only if nothing failed.
