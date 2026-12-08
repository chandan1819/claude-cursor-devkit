---
name: e2e-testing
description: Playwright end-to-end testing - project structure, page objects, resilient locators, fixtures and test data, config for traces/screenshots/video, fixing flaky tests, and running in CI. Use when writing, debugging or stabilising E2E or browser automation tests.
---
# E2E Testing with Playwright

## Structure
```
e2e/
├── pages/            # page objects
├── fixtures.ts       # test.extend with logged-in pages, seeded data
├── auth.setup.ts     # logs in once, saves storageState
└── specs/*.spec.ts   # one user journey per file
playwright.config.ts
```

## Config
```ts
import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["html", { open: "never" }], ["github"]] : "list",
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    { name: "chromium", use: { ...devices["Desktop Chrome"], storageState: "e2e/.auth/user.json" }, dependencies: ["setup"] },
  ],
  webServer: { command: "npm run dev", url: "http://localhost:3000", reuseExistingServer: !process.env.CI },
});
```
Add `e2e/.auth/` to `.gitignore`.

## Page object
```ts
export class UploadPage {
  constructor(private page: Page) {}
  async goto() { await this.page.goto("/upload"); }
  async upload(file: string) {
    await this.page.getByLabel("Video file").setInputFiles(file);
    await this.page.getByRole("button", { name: "Upload" }).click();
    await expect(this.page.getByRole("status")).toHaveText(/uploaded/i);
  }
}
```

## Locators (in order of preference)
`getByRole` → `getByLabel` → `getByText` → `getByTestId`. Never CSS chains or XPath tied to layout.

## Flakiness — causes and fixes
| Symptom | Fix |
|---|---|
| element not ready | web-first assertions (`await expect(l).toBeVisible()`), never `waitForTimeout` |
| depends on test order / shared data | each test creates its own data via API/fixture |
| network race | `await page.waitForResponse(r => r.url().includes("/api/x"))` around the action |
| animations | `use: { reducedMotion: "reduce" }` or disable in test env |
| time-dependent UI | `page.clock.install({ time: … })` |
Debug with `npx playwright test --ui` or `--debug`; open traces with `npx playwright show-trace`.

## CI
Install browsers with `npx playwright install --with-deps chromium`; upload `playwright-report/`
as an artifact on failure; shard large suites (`--shard=1/4`).

## Browser automation scripts (not tests)
Same locator rules; use a persistent context only for your own accounts; never automate
logins or forms with credentials from code — read them from env and keep sessions out of git.
