---
description: Python style and tooling.
paths:
  - "**/*.py"
  - "**/*.pyi"
  - "**/pyproject.toml"
---
# Python Style

- Python **3.11+**. Use `uv` for environments and dependencies when the project has
  `uv.lock`; otherwise a local `.venv` + `requirements.txt` with pinned versions. Never
  install into the system Python.
- Format and lint with **ruff** (`ruff format`, `ruff check --fix`). Type-check public code
  with `mypy` or `pyright` when the project configures it.
- Type hints on all public functions. Prefer `dataclass(frozen=True)` / `NamedTuple` /
  pydantic models over loose dicts for structured data.
- `pathlib.Path` for paths; `encoding="utf-8"` on every `open()`/`read_text()`/`write_text()`.
- `logging` (not `print`) in libraries and long-running jobs; `print` only for CLI output.
- Subprocess: `subprocess.run([...], check=True, timeout=…)` — never `shell=True` with
  interpolated input.
- Config from environment (`os.environ` / `python-dotenv`), validated once at startup.
- Entry points: `if __name__ == "__main__":` calling `main()` that returns an exit code;
  `argparse` (or `typer`) for CLIs.
- No bare `except:`; catch specific exceptions and re-raise with context
  (`raise X(...) from err`).
