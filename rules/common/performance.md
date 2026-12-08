---
description: Performance and context-efficiency guidelines.
---
# Performance

## Code

- Measure before optimizing; keep the benchmark or profile command in the PR description.
- Avoid N+1 I/O: batch network/DB calls, stream large files instead of loading them whole.
- Media work: prefer ffmpeg stream copy over re-encoding when possible; cache intermediate
  renders keyed by a content hash so reruns skip finished steps.
- Concurrency for I/O-bound work (async or thread pools) with a bounded worker count; never
  unbounded fan-out against a rate-limited API.

## Agent context

- Read only what you need: search first, then read the relevant ranges.
- Delegate wide searches and long log reading to subagents and keep only conclusions.
- Use `/save-session` before compaction on long tasks; the pre-compact hook also snapshots.
