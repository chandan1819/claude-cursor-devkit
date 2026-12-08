---
name: python-patterns
description: Idiomatic, production-grade Python 3.11+ patterns - project layout, typing, dataclasses/pydantic, config from env, logging, subprocess, retries, atomic writes and CLIs. Use when writing or reviewing Python modules, scripts and services.
---
# Python Patterns

## Project layout
```
project/
├── pyproject.toml        # deps, ruff, pytest config
├── src/<pkg>/            # importable code; __main__.py for `python -m <pkg>`
├── tests/
├── .env.example          # names only
└── README.md
```

## Config once, validated
```python
from dataclasses import dataclass
import os

@dataclass(frozen=True)
class Settings:
    api_base: str
    timeout_s: float = 30.0

    @classmethod
    def from_env(cls) -> "Settings":
        missing = [k for k in ("API_BASE",) if not os.environ.get(k)]
        if missing:
            raise SystemExit(f"Missing env vars: {', '.join(missing)} (see .env.example)")
        return cls(api_base=os.environ["API_BASE"], timeout_s=float(os.environ.get("TIMEOUT_S", 30)))
```

## Subprocess with timeout and checked result
```python
import subprocess
from pathlib import Path

def run_ffmpeg(args: list[str], timeout_s: int = 600) -> None:
    cmd = ["ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-y", *args]
    result = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout_s)
    if result.returncode != 0:
        raise RuntimeError(f"ffmpeg failed ({result.returncode}): {result.stderr.strip()[-500:]}")
```

## Retries with backoff (retryable errors only)
```python
import random, time
import httpx

RETRYABLE = {429, 500, 502, 503, 504}

def get_json(client: httpx.Client, url: str, attempts: int = 5) -> dict:
    for attempt in range(1, attempts + 1):
        resp = client.get(url, timeout=30)
        if resp.status_code not in RETRYABLE:
            resp.raise_for_status()
            return resp.json()
        if attempt == attempts:
            resp.raise_for_status()
        time.sleep(min(60, 2 ** attempt) + random.random())
    raise AssertionError("unreachable")
```

## Atomic state writes
```python
import json, os, tempfile
from pathlib import Path

def write_json_atomic(path: Path, data: object) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=path.parent, delete=False) as tmp:
        json.dump(data, tmp, ensure_ascii=False, indent=2)
    os.replace(tmp.name, path)
```

## Timezone-aware times (IST)
```python
from datetime import datetime
from zoneinfo import ZoneInfo
IST = ZoneInfo("Asia/Kolkata")
now = datetime.now(IST)
```

## Logging
`logging.basicConfig(level=..., format="%(asctime)s %(levelname)s %(name)s: %(message)s")`
in `main()` only; modules use `log = logging.getLogger(__name__)`.
