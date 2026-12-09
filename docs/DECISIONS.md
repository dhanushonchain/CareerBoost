# Architecture decisions

## ADR 001: Modular monolith

Use one FastAPI service with engine boundaries and a separate Next.js frontend. This keeps domain logic testable without distributed service overhead.

## ADR 002: PostgreSQL and staged migrations

Use PostgreSQL 16 with a pgvector capable image on ARM64. The baseline revision creates only Alembic's version table. Add application tables with their owning feature phase so schema and behavior evolve together.

## ADR 003: Python and JavaScript dependency locks

Target Python 3.12 for broad native wheel support on Apple Silicon and maintain `backend/uv.lock`. Use npm's `frontend/package-lock.json` and CI's `npm ci`. Ranges in manifests allow deliberate lock refreshes.

## ADR 004: Separate liveness and readiness

`/health` reports API liveness without database work. `/ready` executes a database query and uses 503 for unavailable dependencies. Both return small structured responses.

## ADR 005: Browser health request

The landing page calls the public API URL from the browser and validates the response with Zod. Explicit development CORS origins allow this. No credential is placed in the browser.

## ADR 006: Scoring ownership

The future matching engine will own deterministic, versioned scores. AI providers may interpret text but will not assign final compatibility scores.
