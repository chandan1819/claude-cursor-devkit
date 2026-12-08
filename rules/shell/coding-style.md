---
description: Bash/zsh script conventions.
paths:
  - "**/*.sh"
  - "**/*.bash"
  - "**/*.zsh"
---
# Shell Scripts

- Shebang `#!/usr/bin/env bash` and `set -euo pipefail`; quote every expansion (`"$var"`).
- `shellcheck` clean. Use functions and a `main "$@"` entry point for anything > 30 lines.
- macOS ships BSD tools: avoid GNU-only flags (`sed -i ''`, `date -v`) or detect the platform.
- Scheduled jobs (launchd/cron): absolute paths, explicit `PATH`, log to a file with
  timestamps, a lock file to prevent overlapping runs, and a non-zero exit on failure.
- Anything longer than ~100 lines or doing real data handling belongs in Python.
