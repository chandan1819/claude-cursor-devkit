# <Project name>

<One paragraph: what this project does and who/what uses it.>

## Setup

```bash
# Python
uv sync                      # or: python3 -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt
cp .env.example .env         # then fill in values (never commit .env)

# Node
npm ci
```

## Commands

| Task | Command |
|---|---|
| Run | `python -m <pkg>` / `npm run dev` |
| Test | `pytest -q` / `npm test` |
| Lint & format | `ruff check . && ruff format .` / `npm run lint` |
| Type-check | `mypy src` / `npx tsc --noEmit` |

## Layout

```
src/<pkg>/   application code
tests/       tests mirror src/
scripts/     one-off and scheduled scripts
```

## Conventions

- Follow the devkit rules (installed in `.claude/rules/devkit/` and `.cursor/rules/`).
- <Project-specific conventions: naming, data formats, external services, schedules (IST).>

## Do / Don't

- Do run the tests before saying a change works.
- Do ask before publishing, uploading, deleting data or pushing.
- Don't read or print `.env` or credential files.
- Don't commit generated media, renders or large binaries.
