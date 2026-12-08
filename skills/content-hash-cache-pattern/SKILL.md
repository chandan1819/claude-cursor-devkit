---
name: content-hash-cache-pattern
description: Cache expensive per-file or per-step work (TTS, image generation, transcription, ffmpeg renders, PDF/text extraction, API calls) by a SHA-256 of the inputs, so reruns skip finished work, renames still hit, and any input change invalidates automatically. Use when a pipeline redoes slow or paid work on rerun, or when adding a --no-cache flag.
---
# Content-Hash Cache

## When to use
- A pipeline step is slow or costs money (TTS, image generation, rendering, transcription,
  paid API calls) and reruns redo it.
- Results depend only on inputs you can enumerate (file bytes, prompt text, settings, tool version).
- You want caching without changing the pure function that does the work.

**Don't use** when results depend on time or remote state (prices, "latest" feeds), or when
inputs are cheaper to recompute than to hash.

## Key = hash of everything that affects the output
```python
import hashlib, json
from pathlib import Path

CACHE_VERSION = "1"            # bump when the step's logic changes
_CHUNK = 1 << 16

def file_digest(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        while chunk := f.read(_CHUNK):
            h.update(chunk)
    return h.hexdigest()

def cache_key(step: str, *, files: list[Path] = (), params: dict | None = None) -> str:
    h = hashlib.sha256(f"{step}:{CACHE_VERSION}".encode())
    for p in files:
        h.update(file_digest(p).encode())
    h.update(json.dumps(params or {}, sort_keys=True, ensure_ascii=False).encode("utf-8"))
    return h.hexdigest()
```
Include in `params` every setting that changes output: voice, model/engine name, resolution,
fps, codec flags, tool version (`ffmpeg -version` first line). Keys are path-independent:
moving or renaming an input still hits the cache.

## Store results next to a small JSON manifest, written atomically
```python
import os, shutil, tempfile

CACHE_DIR = Path(os.environ.get("PIPELINE_CACHE", "~/.cache/pipeline")).expanduser()

def cached_file(step: str, key: str, ext: str, produce) -> Path:
    """Return the cached artifact for key, calling produce(tmp_path) only on a miss."""
    out = CACHE_DIR / step / key[:2] / f"{key}{ext}"
    if out.exists() and out.stat().st_size > 0:
        return out
    out.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=out.parent, suffix=ext)
    os.close(fd)
    try:
        produce(Path(tmp))                     # the expensive, pure step
        os.replace(tmp, out)                   # atomic: no half-written cache entries
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)
    return out
```
Usage: `audio = cached_file("tts", cache_key("tts", params={"text": line, "voice": v}), ".mp3", lambda p: synth(line, v, p))`
then copy or link the result into the run's work folder.

## Practices
- A `--no-cache` flag bypasses reads (still writes); `--clear-cache STEP` deletes one step's folder.
- Validate on read when cheap (non-empty file, `ffprobe` duration > 0) and treat corrupt entries as misses.
- Log hits and misses per step in the run summary so you can see savings.
- Cap size: prune least-recently-used entries when the cache exceeds a limit
  (`find ~/.cache/pipeline -atime +30 -delete` from a weekly job is often enough).
- Never cache responses that contain secrets or personal data.

## Anti-patterns
Keying by path or mtime; forgetting a parameter in the key (stale results); writing straight
to the final path; caching non-deterministic output and expecting reproducibility; storing
the cache inside the git repo.
