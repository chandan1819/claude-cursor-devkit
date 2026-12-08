---
description: The default feature workflow from research to commit.
---
# Development Workflow

1. **Understand** — read the relevant code and docs first. Search the codebase and the
   package registry for an existing solution before writing new code (`search-first` skill).
2. **Plan** — for multi-file work, use `/plan` (planner agent): phases, risks, files touched,
   test strategy. Wait for my go-ahead on large plans.
3. **Test first** — `/tdd` for logic-heavy work.
4. **Implement** — smallest change, matching the existing style of the codebase.
5. **Verify** — `/verify`: build, types, lint, tests, security scan. Fix before moving on.
6. **Review** — `/code-review` (code-reviewer + language reviewer; security-reviewer for
   auth, input handling, payments, file I/O).
7. **Commit** — `/commit` with a Conventional Commit message, only when asked.
8. **Remember** — `/save-session` at the end of long work; `/learn` when we discovered
   something worth keeping.
