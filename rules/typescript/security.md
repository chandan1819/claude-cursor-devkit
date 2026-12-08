---
description: TS/JS-specific security checks.
paths:
  - "**/*.ts"
  - "**/*.tsx"
  - "**/*.js"
  - "**/*.jsx"
---
# TypeScript Security

- Never `eval`, `new Function`, or `dangerouslySetInnerHTML` with unsanitized data.
- Server secrets never reach client bundles (`NEXT_PUBLIC_*`/`VITE_*` are public by design).
- Validate request bodies with a schema; set security headers; enable CSRF protection for
  cookie auth.
- `npm audit --omit=dev` (or pnpm/yarn equivalent) in `/security-scan`; review new
  dependencies (maintainer, downloads, install scripts).
