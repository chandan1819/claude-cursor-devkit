---
name: api-design
description: REST/HTTP API design conventions - resource naming, status codes, validation, pagination, errors, idempotency keys, versioning, webhooks. Use when designing or reviewing an API (FastAPI, Express, Next.js routes).
---
# API Design

- **Resources** are plural nouns: `GET /videos`, `POST /videos`, `GET /videos/{id}`,
  `PATCH /videos/{id}`; actions that are not CRUD become sub-resources: `POST /videos/{id}/publish`.
- **Status codes**: 200 OK, 201 Created (+`Location`), 202 Accepted (async job), 204 No Content,
  400 validation, 401 unauthenticated, 403 forbidden, 404, 409 conflict, 422 semantic error,
  429 rate limited (+`Retry-After`), 5xx server.
- **Errors** in one shape: `{"error": {"code": "video_not_found", "message": "…", "details": {…}}}`.
- **Validation** with a schema (pydantic / zod) at the edge; reject unknown fields on writes.
- **Pagination**: cursor-based `?limit=50&cursor=…` returning `next_cursor`; cap `limit`.
- **Idempotency**: `Idempotency-Key` header on POSTs that create or charge; store and replay
  the first response.
- **Long jobs**: return 202 with a job id; `GET /jobs/{id}` for status; webhooks optional.
- **Webhooks** (incoming): verify the signature with a constant-time compare, check timestamp
  freshness, process idempotently, respond fast and do work async.
- **Versioning**: additive changes only within a version; breaking changes get `/v2`.
- **Security**: authn on every route by default, authz per resource, rate limits, no secrets
  or stack traces in responses, CORS allow-list.
