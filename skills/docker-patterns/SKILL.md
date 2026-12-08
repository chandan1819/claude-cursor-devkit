---
name: docker-patterns
description: Docker and Docker Compose for local development and small deployments - multi-stage builds for Python and Node, non-root images, .dockerignore, compose services with healthchecks, volumes, networking, secrets and debugging. Use when writing or reviewing a Dockerfile or compose file.
---
# Docker Patterns

## Python image (uv, multi-stage, non-root)
```dockerfile
FROM python:3.12-slim AS build
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project
COPY src ./src
RUN uv sync --frozen --no-dev

FROM python:3.12-slim
RUN useradd --create-home --uid 10001 app
WORKDIR /app
COPY --from=build --chown=app:app /app /app
ENV PATH="/app/.venv/bin:$PATH" PYTHONUNBUFFERED=1
USER app
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=3s CMD python -c "import urllib.request;urllib.request.urlopen('http://localhost:8000/health')"
CMD ["uvicorn", "app.main:create_app", "--factory", "--host", "0.0.0.0", "--port", "8000"]
```

## Node image
```dockerfile
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-slim
WORKDIR /app
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
USER node
CMD ["node", "dist/server.js"]
```
Media images need ffmpeg: `RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg fonts-noto-core && rm -rf /var/lib/apt/lists/*`.

## .dockerignore (always)
```
.git
.env
.env.*
!.env.example
.venv
node_modules
__pycache__
*.mp4
*.wav
output/
```

## Compose for local dev
```yaml
services:
  api:
    build: .
    env_file: .env
    ports: ["127.0.0.1:8000:8000"]     # bind to localhost, not 0.0.0.0
    depends_on:
      db: { condition: service_healthy }
    volumes: ["./src:/app/src"]        # live reload in dev only
  db:
    image: postgres:16
    environment: { POSTGRES_PASSWORD_FILE: /run/secrets/db_password }
    secrets: [db_password]
    volumes: [pgdata:/var/lib/postgresql/data]
    healthcheck: { test: ["CMD-SHELL", "pg_isready -U postgres"], interval: 5s, retries: 10 }
volumes: { pgdata: {} }
secrets:
  db_password: { file: ./secrets/db_password.txt }   # git-ignored
```

## Security
Pin base images (tag, ideally digest); non-root `USER`; no secrets in `ENV`/`ARG` or layers;
read-only root filesystem where possible (`read_only: true` + `tmpfs`); drop capabilities;
scan with `docker scout cves` or `trivy image`.

## Debugging
`docker compose logs -f api` · `docker compose exec api sh` · `docker compose config`
(rendered config) · `docker image history <img>` (layer sizes) · `docker system df` (disk).

## Apple Silicon
Images build for arm64 by default; deploy targets are often amd64:
`docker buildx build --platform linux/amd64,linux/arm64 -t name:tag --push .`
