---
name: tdd-workflow
description: Test-driven development workflow for Python (pytest) and TypeScript (Vitest/Jest/node:test). Use when writing new features, fixing bugs or refactoring logic that needs tests first, with 80%+ coverage on changed code.
---
# TDD Workflow

## When to use
New features with real logic, bug fixes (always start with a reproducing test), refactors of
code without tests (write characterization tests first).

## How it works
1. **Pick the runner** from the repo: `pyproject.toml`/`pytest.ini` → pytest;
   `vitest.config.*` → Vitest; `jest.config.*` → Jest; otherwise `node --test`.
2. **Red** — one behaviour, one test, run it, confirm it fails for the expected reason.
3. **Green** — minimum code to pass. Resist generalizing.
4. **Refactor** — names, duplication, structure; tests stay green.
5. **Edge cases** — empty input, boundaries, invalid input, external failure (timeout, 429, 500).
6. **Coverage** — `pytest --cov=<pkg> --cov-report=term-missing` or `vitest run --coverage`.

## Examples

```python
# tests/test_slug.py — red first
from mypkg.slug import slugify

def test_slugify_keeps_devanagari():
    assert slugify("एक घमंडी बाघ") == "एक-घमंडी-बाघ"

def test_slugify_strips_unsafe_chars():
    assert slugify('a/b:c*?"<>|') == "a-b-c"
```

```ts
// slug.test.ts
import { describe, it, expect } from "vitest";
import { slugify } from "./slug";

describe("slugify", () => {
  it("collapses whitespace to single dashes", () => {
    expect(slugify("  hello   world ")).toBe("hello-world");
  });
});
```

## Anti-patterns
Tests that assert nothing; mocking the unit under test; sleeps instead of fake timers;
snapshot tests of large objects nobody reads; editing a test to match a bug.
