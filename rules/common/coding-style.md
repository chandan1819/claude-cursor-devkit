---
description: Language-agnostic coding style. Language rules may override details.
---
# Coding Style

## Principles

- **KISS** — the simplest thing that works. Clarity beats cleverness.
- **YAGNI** — no abstraction before the second real caller; no config option for a value
  that never changes.
- **DRY, with judgement** — extract when duplication is real (3+ copies or a shared bug risk),
  not speculative.
- **Prefer immutability** — return new values instead of mutating inputs; mutate only local
  state you own, and say so when performance requires in-place changes.

## Structure

- Many small, cohesive files beat a few large ones: aim for 200–400 lines, treat 800 as a
  ceiling for hand-written source.
- Functions do one thing; under ~50 lines; nesting no deeper than 3–4 levels (use early returns).
- Organize by feature/domain, not by technical type.
- Named constants for thresholds, timeouts, limits and magic strings.

## Errors and input

- Validate at boundaries (CLI args, HTTP input, files, env vars, API responses) and fail fast
  with a message that says what was wrong and how to fix it.
- Never swallow errors silently. Catch only what you can handle; add context when re-raising.
- External calls (network, subprocess, ffmpeg) get timeouts and bounded retries with backoff.

## Naming and comments

- Names say what a thing is or does; booleans read as claims (`is_ready`, `hasAccess`).
- Comments explain *why*, not *what*. Delete commented-out code.

## Done checklist

- [ ] Readable names, small functions, no deep nesting
- [ ] Errors handled with context; no silent `except:` / empty `catch`
- [ ] No hardcoded secrets, paths to my home directory, or magic numbers
- [ ] No leftover debug output (`print`, `console.log`, `breakpoint()`, `debugger`)
- [ ] Tests and linters pass
