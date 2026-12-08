---
description: Measure test coverage, find the riskiest untested code and add tests for it.
argument-hint: "[path or module]"
---
Improve coverage for **$ARGUMENTS** (default: changed files vs the default branch).

1. Run coverage (`pytest --cov --cov-report=term-missing`, `vitest run --coverage`, or
   `c8 node --test`).
2. Rank uncovered code by risk: error paths, money/data-loss paths, parsing, branching logic.
3. Add focused tests for the top items (follow `common/testing`), re-run, and report
   before/after numbers. Do not write tests that only execute lines without assertions.
