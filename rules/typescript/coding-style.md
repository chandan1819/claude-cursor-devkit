---
description: TypeScript / JavaScript style and tooling.
paths:
  - "**/*.ts"
  - "**/*.tsx"
  - "**/*.js"
  - "**/*.jsx"
  - "**/*.mjs"
  - "**/*.cjs"
---
# TypeScript / JavaScript Style

- TypeScript with `"strict": true` for new code; Node **20+** LTS; ESM unless the project is CJS.
- No `any` — use `unknown` and narrow. Validate external data with `zod` (or similar) at the
  boundary and derive types from the schema.
- `const` by default; spread/`map`/`filter` instead of mutating inputs.
- `async`/`await` with explicit error handling; no floating promises; `Promise.all` with a
  concurrency limit for I/O fan-out.
- Use the project's package manager (lockfile decides: npm / pnpm / yarn / bun). Do not mix.
- Lint/format with the project's ESLint/Prettier/Biome config; do not loosen rules to pass.
- No `console.log` left in committed code (use a logger, or remove).
- Child processes via `execFile`/`spawn` with argument arrays, never `exec` with interpolation.
