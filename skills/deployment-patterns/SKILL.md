---
name: deployment-patterns
description: Shipping small services and scheduled jobs safely - deployment strategies, CI/CD with GitHub Actions, health checks, environment config and secrets, migrations, rollback and a production-readiness checklist. Use when setting up deployment, CI/CD or preparing a service for production.
---
# Deployment Patterns

## Pick the simplest strategy that fits
| Strategy | Use when | Rollback |
|---|---|---|
| Recreate | personal tools, downtime is fine | redeploy previous image |
| Rolling | stateless services, ≥ 2 instances | platform rollback |
| Blue/green | zero downtime, easy switch | flip traffic back |
| Canary | risky changes with real traffic | route 100% to stable |

Most solo projects: build an immutable image tagged with the git SHA, deploy it, keep the
previous tag ready.

## GitHub Actions pipeline
```yaml
name: deploy
on: { push: { branches: [main] } }
permissions: { contents: read, packages: write }
concurrency: { group: deploy, cancel-in-progress: false }
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: astral-sh/setup-uv@v5
      - run: uv sync --frozen && uv run pytest -q
  deploy:
    needs: test
    runs-on: ubuntu-latest
    environment: production          # requires approval if configured
    steps:
      - uses: actions/checkout@v4
      - run: docker build -t ghcr.io/${{ github.repository }}:${{ github.sha }} .
      # push + deploy step for your host (Fly, Render, a VPS via SSH…)
```
Secrets live in GitHub Environments, never in the workflow file; least-privilege
`permissions:`; deploys are serialized with `concurrency`.

## Health checks
- `/health` (liveness): process is up — no dependencies.
- `/ready` (readiness): can reach DB/queue/required APIs — used before routing traffic.
- Scheduled jobs: a heartbeat (last successful run timestamp) checked by an external monitor.

## Config
12-factor: everything environment-specific comes from env vars validated at startup; the
same image runs in every environment; `.env.example` documents every variable.

## Database migrations
Expand → migrate data → contract. Each deploy must work with both the old and new schema;
never drop/rename a column in the same deploy that stops using it. Back up before
destructive migrations.

## Rollback
Document the one command that redeploys the previous version, and test it once. Keep
migrations reversible or forward-fixable.

## Production-readiness checklist
- [ ] Tests and lint pass in CI; image tagged with git SHA
- [ ] Secrets in the platform's secret store; none in images or logs
- [ ] Health/readiness endpoints; restarts on crash
- [ ] Structured logs with timestamps (IST or UTC, stated); errors alert somewhere you read
- [ ] Timeouts, retries with backoff, rate limits on public endpoints
- [ ] Backups for stateful data, restore tested
- [ ] Rollback command documented and tested
- [ ] Cost ceiling known (free-tier limits, quotas)
