---
name: typescript-patterns
description: TypeScript/Node patterns - strict config, schema validation with zod, typed errors, fetch with timeout, bounded concurrency, ESM CLIs. Use when writing or reviewing TS/JS code.
---
# TypeScript Patterns

## tsconfig essentials
`"strict": true, "noUncheckedIndexedAccess": true, "module": "NodeNext", "target": "ES2022"`.

## Validate at the boundary
```ts
import { z } from "zod";
const Video = z.object({ id: z.string(), title: z.string().min(1), durationS: z.number().positive() });
export type Video = z.infer<typeof Video>;
export const parseVideo = (raw: unknown): Video => Video.parse(raw);
```

## fetch with timeout
```ts
export async function getJson<T>(url: string, schema: z.ZodType<T>, timeoutMs = 15_000): Promise<T> {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`GET ${url} failed: ${res.status} ${res.statusText}`);
  return schema.parse(await res.json());
}
```

## Bounded concurrency
```ts
export async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i]!); }
  });
  await Promise.all(workers);
  return out;
}
```

## Result-style errors for expected failures
```ts
type Result<T, E = Error> = { ok: true; value: T } | { ok: false; error: E };
```
Throw for programmer errors; return `Result` for expected, recoverable failures.

## Child processes
`execFile("ffmpeg", ["-y", "-i", input, output])` — never `exec(\`ffmpeg -i ${input}\`)`.
