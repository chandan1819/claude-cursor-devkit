---
description: TS/JS testing with Vitest/Jest/node:test and Playwright.
paths:
  - "**/*.test.ts"
  - "**/*.spec.ts"
  - "**/*.test.js"
  - "**/*.test.tsx"
---
# TypeScript Testing

- Use the project's runner (Vitest > Jest > `node:test` for zero-dependency packages).
- Component tests with Testing Library; query by role/label, not CSS selectors.
- E2E with Playwright: stable `getByRole`/`data-testid` locators, no fixed timeouts,
  traces on failure.
- Mock network with MSW or a local server; never call real third-party APIs in tests.
