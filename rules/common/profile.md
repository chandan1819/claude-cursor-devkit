---
description: Who I am and how I like to work. Applies to every project.
---
# Developer Profile

- **Name:** Chandan Sinha · **GitHub:** [@chandan1819](https://github.com/chandan1819)
- **Machine:** macOS (Apple Silicon), zsh, Homebrew. Timezone **IST (UTC+05:30)**: write
  schedules, cron/launchd times and log timestamps in IST unless a project says otherwise.
- **Main stack:** Python 3 (automation and media pipelines, CLIs, FastAPI), TypeScript/Node
  (tooling, HTML-to-video, small web apps), shell scripts, ffmpeg.
- **Tools:** Claude Code and Cursor only. Do not add configuration, SDKs or instructions for
  other AI coding assistants.

## Working agreement

- Plan first for anything touching more than ~3 files; small fixes can go straight to code.
- Prefer the smallest change that solves the problem. No drive-by refactors.
- Show evidence: run the tests / the script / the build and report what actually happened.
  If something was not verified, say so plainly.
- Ask before anything outward-facing or hard to undo: pushing, publishing, deleting data,
  sending messages, changing cloud resources, spending money.
- Keep secrets in `.env` (git-ignored) with a committed `.env.example`. Never print, log or
  commit secret values.
- Text may be Hindi (Devanagari) or English. Always read/write files as UTF-8 and never
  "fix" non-ASCII text.
- Long jobs (renders, uploads, batch runs) go in the background with a log file; do not
  block the session waiting on them.
