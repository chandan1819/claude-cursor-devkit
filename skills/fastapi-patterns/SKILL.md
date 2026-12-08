---
name: fastapi-patterns
description: Production FastAPI patterns - project layout, app factory with lifespan, pydantic-settings config, pydantic v2 schemas, dependency injection, routers, service layer, background work, error handling and testing with httpx/pytest. Use when building or reviewing a FastAPI service.
---
# FastAPI Patterns

## Layout
```
app/
├── main.py            # create_app(), lifespan
├── config.py          # Settings (pydantic-settings)
├── deps.py            # shared dependencies (db session, current user, settings)
├── routers/videos.py  # HTTP layer only: parse, call service, map errors
├── services/videos.py # business logic, no FastAPI imports
├── schemas/videos.py  # request/response models
└── db.py
tests/
```

## App factory + lifespan
```python
from contextlib import asynccontextmanager
from fastapi import FastAPI
import httpx

@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.http = httpx.AsyncClient(timeout=30)
    yield
    await app.state.http.aclose()

def create_app() -> FastAPI:
    app = FastAPI(title="videos", lifespan=lifespan)
    app.include_router(videos.router, prefix="/videos", tags=["videos"])
    return app
```

## Config
```python
from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    database_url: str
    api_token: str
    timezone: str = "Asia/Kolkata"

@lru_cache
def get_settings() -> Settings:
    return Settings()
```

## Schemas (v2) — separate create/update/read models
```python
from pydantic import BaseModel, ConfigDict, Field

class VideoCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str = Field(min_length=1, max_length=100)
    duration_s: float = Field(gt=0, le=180)

class VideoRead(VideoCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int
```

## Router → service, with typed errors
```python
from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, status

router = APIRouter()

@router.post("", response_model=VideoRead, status_code=status.HTTP_201_CREATED)
async def create_video(body: VideoCreate, svc: Annotated[VideoService, Depends(get_video_service)]):
    try:
        return await svc.create(body)
    except DuplicateTitle as err:
        raise HTTPException(status.HTTP_409_CONFLICT, detail=str(err)) from err
```

## Rules
- `async def` endpoints must not call blocking code (`requests`, `time.sleep`, heavy CPU);
  use `httpx.AsyncClient`, or a plain `def` endpoint (runs in a threadpool), or a worker.
- Long jobs (renders, uploads): return 202 + job id; run in a worker/queue, not `BackgroundTasks`,
  when they take more than a few seconds or must survive restarts.
- Auth as a dependency applied to routers; never trust client-sent user ids.
- `response_model` on every route so internal fields never leak.
- Global exception handler returns `{"error": {"code", "message"}}`; no stack traces.

## Testing
```python
import pytest
from httpx import ASGITransport, AsyncClient

@pytest.fixture
async def client(app_with_overrides):
    async with AsyncClient(transport=ASGITransport(app=app_with_overrides), base_url="http://t") as c:
        yield c

async def test_create_video_rejects_unknown_fields(client):
    r = await client.post("/videos", json={"title": "x", "duration_s": 10, "extra": 1})
    assert r.status_code == 422
```
Override dependencies (`app.dependency_overrides[get_settings] = ...`) instead of patching.
