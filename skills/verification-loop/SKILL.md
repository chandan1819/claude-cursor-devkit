---
name: verification-loop
description: Evidence-based verification before declaring work done - detects the stack and runs build, types, lint, tests, coverage, secret and debug-statement checks, then reports PASS/FAIL per check. Use before commits, PRs and when claiming a task is complete.
---
# Verification Loop

Claims of "done" need evidence. Detect the stack, run what exists, report honestly.

| Stack signal | Build/compile | Lint/format | Types | Tests |
|---|---|---|---|---|
| `pyproject.toml` / `requirements.txt` | `python -m compileall -q src` | `ruff check .` · `ruff format --check .` | `mypy` / `pyright` if configured | `pytest -q` |
| `package.json` | `npm run build` (if script) | `npm run lint` · `prettier --check` | `npx tsc --noEmit` | `npm test` |
| `*.sh` | — | `shellcheck **/*.sh` | — | `bats` if present |

Then:
```bash
git diff --cached --name-only | rg -i '(^|/)\.env($|\.)|\.pem$|\.key$|token\.json' && echo "SECRET FILE STAGED"
git diff | rg -n '^\+.*(console\.log|breakpoint\(\)|pdb\.set_trace|debugger;)'
```

## Report format
```
| Check | Command | Result |
|-------|---------|--------|
| Lint  | ruff check . | PASS |
| Tests | pytest -q    | FAIL — 2 failed (test_upload.py::test_retry) |
Overall: NOT READY — fix failing tests
```
Never mark a check PASS that was not run; mark it SKIPPED with the reason.
