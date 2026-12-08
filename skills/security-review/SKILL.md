---
name: security-review
description: Security checklist and grep patterns for reviewing code that handles input, auth, secrets, files, subprocesses, payments or third-party APIs. Use before committing sensitive changes or when asked for a security audit.
---
# Security Review

## Quick grep sweep
```bash
rg -n --hidden -g '!.git' -e 'shell=True' -e 'yaml\.load\(' -e 'pickle\.loads' -e 'eval\(' \
   -e 'verify=False' -e 'dangerouslySetInnerHTML' -e 'child_process\.exec\(' -e 'new Function\('
rg -n --hidden -g '!.git' -e 'sk-ant-' -e 'ghp_' -e 'github_pat_' -e 'AKIA[0-9A-Z]{16}' -e 'BEGIN .*PRIVATE KEY'
git ls-files | rg -i '(^|/)\.env($|\.)|token\.json|client_secret|\.pem$|\.key$'
```

## Checklist
1. Secrets only from env; `.env` ignored; nothing secret in logs, errors or URLs.
2. Input validated by schema; file paths resolved inside an allowed root.
3. Queries parameterized; subprocess with argument lists.
4. AuthN on every route; AuthZ checks ownership (no IDOR).
5. Outbound HTTP has timeouts and TLS verification; user-supplied URLs are allow-listed (SSRF).
6. Dependencies audited (`pip-audit`, `npm audit --omit=dev`); lockfiles committed.
7. Agent/LLM features: untrusted text is kept separate from instructions; tools run with
   least privilege; outputs that trigger actions are validated.

## If a secret leaked
Rotate first, then remove from history (`git filter-repo`) and force-push only with the
owner's explicit approval; check provider logs for misuse.
