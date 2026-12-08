---
description: Implement a change test-first (red, green, refactor) with coverage on changed code.
argument-hint: <behaviour to implement or bug to fix>
---
Implement **$ARGUMENTS** with test-driven development via the **tdd-guide** agent.

- Detect the test runner from the project (pytest / Vitest / Jest / node:test).
- For a bug: first write a test that reproduces it and show it failing.
- Cycle red → green → refactor, one behaviour at a time; show the failing and then passing
  test output at each step.
- Finish with the full suite plus coverage for the changed modules (target ≥ 80%) and
  report the numbers.
