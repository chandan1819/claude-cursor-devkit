# Notice

This project is a customized derivative of **ECC** by Affaan Mustafa
(<https://github.com/affaan-m/ECC>, MIT License, reviewed at commit `4adeee6`, 2026-11-19).

What was taken: the overall model (rules + subagents + slash commands + skills + hooks), the
choice of core agents and workflows (planner, code/security reviewers, TDD, build fixer,
verification loop, session save/resume, learning), and the categories of hook protections.

What changed: support for every assistant other than Claude Code and Cursor was removed;
content was rewritten and condensed for a Python/TypeScript/automation-pipeline workflow on
macOS; the hook system was reimplemented as one dependency-free engine with two thin adapters
and a test suite; the installer was rewritten with dry-run, manifest-based uninstall, backups
and JSON config merging.
