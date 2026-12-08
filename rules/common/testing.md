---
description: Testing requirements and the TDD loop.
---
# Testing

- New behaviour and bug fixes come with tests. A bug fix starts with a failing test that
  reproduces the bug.
- Target **80%+ line coverage** on new/changed code for libraries and services; scripts and
  pipelines need at least a smoke test of the happy path plus the riskiest failure path.
- Test types: unit (pure logic), integration (DB, filesystem, HTTP with a local server or
  recorded fixtures), end-to-end (Playwright) for critical user flows only.
- Tests are deterministic: no real network, no wall-clock sleeps, fixed random seeds,
  temp dirs for files. Mock at the boundary, not inside the unit.
- Name tests after behaviour: `test_upload_retries_on_429`, `it("rejects expired tokens")`.

## TDD loop

1. **Red** — write the smallest test that fails for the right reason.
2. **Green** — write the minimum code to pass.
3. **Refactor** — clean up with tests green.
4. Run the full suite before declaring done; paste the summary line as evidence.

If tests fail: fix the implementation, not the test — unless the test is wrong, in which
case say why.
