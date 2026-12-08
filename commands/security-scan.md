---
description: Security audit of the repo or the current diff - secrets, dependencies, injection, unsafe config.
argument-hint: "[diff|repo]"
---
Run a security scan, scope **$ARGUMENTS** (default `diff`).

1. **Secrets**: search the scope (and for `repo`, git history via `git log -p -S` for key
   prefixes) for credentials; confirm `.env*`, token and key files are git-ignored.
2. **Dependencies**: `pip-audit` / `uv pip audit`, `npm audit --omit=dev` (or pnpm/yarn) —
   only if the tool is available; never install tools without asking.
3. **Static checks**: `bandit -r` for Python if available; grep for `shell=True`, `eval(`,
   `yaml.load(`, `pickle.loads`, `verify=False`, `dangerouslySetInnerHTML`, `exec(`.
4. Delegate the findings plus the diff to the **security-reviewer** agent for triage.
5. Report by severity with `path:line`, exploit scenario and fix. Ask before changing code.
