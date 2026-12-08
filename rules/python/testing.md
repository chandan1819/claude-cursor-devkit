---
description: Python testing with pytest.
paths:
  - "**/*.py"
  - "**/conftest.py"
---
# Python Testing

- **pytest** with fixtures; `tmp_path` for files; `monkeypatch` for env vars.
- Mock HTTP with `responses`/`respx` or a local test server; never hit real APIs in tests.
- Subprocess-heavy code (ffmpeg etc.): isolate the command builder as a pure function and
  test the argument list; run one real smoke test on a tiny fixture behind a marker.
- Coverage: `pytest --cov=<pkg> --cov-report=term-missing`; aim for 80% on changed code.
- Mark slow / networked tests (`@pytest.mark.slow`) and keep the default run fast.
