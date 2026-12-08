---
description: Python-specific security checks.
paths:
  - "**/*.py"
---
# Python Security

- `yaml.safe_load`, never `yaml.load`; never `pickle`/`eval`/`exec` on untrusted input.
- `subprocess` with argument lists; `shlex.quote` only when a shell is unavoidable.
- `requests`/`httpx` always with a `timeout`; never `verify=False`.
- Resolve user-supplied paths and confirm `path.is_relative_to(base)`.
- Secrets via env; scan with `pip-audit` (deps) and `bandit -r` (code) in `/security-scan`.
- OAuth token files (`token.json`, `client_secret*.json`) are git-ignored and `chmod 600`.
