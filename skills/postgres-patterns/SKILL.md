---
name: postgres-patterns
description: PostgreSQL schema design, indexing, query optimization, migrations, connection pooling and safety patterns, including Supabase specifics. Use when designing tables, writing SQL, reviewing queries or migrations, or debugging slow queries.
---
# PostgreSQL Patterns

## Schema
- Primary keys: `bigint generated always as identity` (or `uuid` v7 when ids are public).
- `timestamptz` always (never `timestamp`); store UTC, convert to IST for display.
- `text` over `varchar(n)` unless the limit is a real rule; enforce with `CHECK`.
- `NOT NULL` by default; foreign keys with explicit `ON DELETE`; `CHECK` for enums or a
  lookup table; `jsonb` only for genuinely schemaless data.
- `created_at timestamptz not null default now()`, `updated_at` maintained by trigger or app.

## Indexing quick reference
| Query | Index |
|---|---|
| `WHERE a = ? AND b > ?` | `btree (a, b)` — equality columns first |
| `WHERE status = 'pending'` (rare value) | partial: `(created_at) WHERE status = 'pending'` |
| `ORDER BY created_at DESC LIMIT 20` | `btree (created_at DESC)` |
| `jsonb @> '{...}'` | `gin (data jsonb_path_ops)` |
| full-text / fuzzy | `gin (to_tsvector(...))` / `pg_trgm` |
| foreign key columns | always index them (joins and cascades) |

Create indexes on live tables with `CREATE INDEX CONCURRENTLY` (outside a transaction).

## Queries
- Parameterized only. Select the columns you need.
- Diagnose with `EXPLAIN (ANALYZE, BUFFERS)`; look for Seq Scan on big tables, row-estimate
  mismatches, nested loops over large sets.
- Avoid N+1: join or `WHERE id = ANY($1)`.
- Pagination: keyset (`WHERE (created_at, id) < ($1, $2) ORDER BY created_at DESC, id DESC LIMIT 50`), not big `OFFSET`.
- Upserts: `INSERT … ON CONFLICT (key) DO UPDATE SET …` for idempotent jobs.
- Job queues: `SELECT … FOR UPDATE SKIP LOCKED LIMIT n`.

## Migrations (zero downtime)
Add nullable column → backfill in batches → add constraint `NOT VALID` → `VALIDATE
CONSTRAINT`. Never rewrite a big table in one transaction; set `lock_timeout = '5s'` in
migrations.

## Connections
Pool (pgbouncer / Supabase pooler, transaction mode) for serverless; size the app pool well
below `max_connections`; set `statement_timeout` per role.

## Supabase
Enable Row Level Security on every exposed table and write explicit policies; never ship the
`service_role` key to clients; index columns used in RLS policies.

## Health queries
```sql
-- slowest statements (needs pg_stat_statements)
select query, calls, mean_exec_time from pg_stat_statements order by mean_exec_time desc limit 10;
-- unused indexes
select relname, indexrelname, idx_scan from pg_stat_user_indexes where idx_scan = 0;
```
