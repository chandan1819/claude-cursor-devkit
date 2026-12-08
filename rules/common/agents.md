---
description: When to delegate to which subagent.
---
# Agents

Delegate when a task is self-contained and would flood the main context. Pass the relevant
rules and file paths in the prompt — subagents start cold.

| Situation | Agent |
|---|---|
| Multi-file feature or refactor | `planner` |
| Architecture / design trade-off | `architect` |
| Blueprint for a feature in this codebase | `code-architect` |
| New feature or bug fix with logic | `tdd-guide` |
| Any code just written or changed | `code-reviewer` (+ `python-reviewer` / `typescript-reviewer` / `java-reviewer` / `shell-reviewer`) |
| Auth, input handling, secrets, file uploads, payments | `security-reviewer` |
| Build, type or dependency errors | `build-error-resolver` |
| try/except, fallbacks, retries added | `silent-failure-hunter` |
| Scheduled jobs, media/ETL pipelines, uploaders | `pipeline-reviewer` |
| Critical user flows in a web app | `e2e-runner` |
| Dead code, duplicate helpers | `refactor-cleaner` |
| Working code that is hard to read | `code-simplifier` |
| SQL, ORM models, migrations | `database-reviewer` |
| Something is slow or memory-hungry | `performance-optimizer` |
| Unsure about a library/API/CLI | `docs-lookup` |
| README / docs drift | `doc-updater` |

Run independent agents in parallel (e.g. code + security review of the same diff).
