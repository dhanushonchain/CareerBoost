# Development log

## 2026-12-09 — Phase 1 foundation

- Inspected an empty repository on `main` with the authorised `origin` remote.
- Confirmed ARM64 host, Node/npm, uv, Python, and Docker CLI. Docker daemon was unavailable at inspection time.
- Added Next.js and FastAPI foundations, PostgreSQL Compose configuration, Alembic baseline, explicit CORS, health/readiness endpoints, CI, and project documentation.
- Dependency installation and foundation checks completed before the hackathon MVP pivot.

Update this log and the roadmap during each subsequent phase.

## 2026-12-09 — One-hour hackathon MVP pivot

- Added PDF and manual text analysis, optional structured LLM extraction with evidence validation, and a local evidence-based fallback.
- Added JSON skill aliases, eight role definitions, directional relationships, deterministic scoring with unavailable-component renormalisation, skill gap views and explanations.
- Added five question interviews, server-held rubrics, optional AI evaluation, local rubric fallback, conservative capability updates, score recalculation and roadmaps.
- Added interactive SVG SkillGraph and complete frontend flow. Demo sessions are in memory and can be deleted.
- Validation: backend tests, Ruff, frontend lint/types/build, live API requests, and browser smoke flow including PDF upload. See current command output for exact results.

## 2026-12-09 — Gemini and Docker validation

- Added official `google-genai` SDK integration for evidence-checked resume extraction, interview questions, answer evaluation, and validated roadmap suggestions. Compatibility scoring remains deterministic.
- Verified the supplied key can list Flash models and selected `gemini-2.5-flash`. Live Gemini calls and a browser end-to-end run exercised all four AI outputs; local fallback remains labelled.
- Added ARM64-compatible frontend and backend Docker images, optional runtime Gemini env file, and Compose networking. Verified `docker compose up --build -d`, container health, public endpoints, and browser flow.
- No commit or push was made during this validation task.

## 2026-12-09 — Vercel demo deployment

- Pushed the validated Gemini and Docker integration as `7686aad` after explicit approval.
- Deployed separate FastAPI and Next.js Vercel projects, connected them to the repository, configured per-project root directories, and stored the Gemini key as a server-side secret.
- Verified public frontend and API health responses, explicit CORS, and live Gemini browser flows for both text and PDF resumes through interview feedback and data clearing.
- Readiness reports unavailable because no hosted database is configured. In-memory interview sessions are not durable across serverless instances; deployment remains a demo.

## 2026-12-09 — Render and Neon backend

- Created a free Render FastAPI service in Singapore linked to the repository and configured Gemini, explicit frontend CORS, and a pooled Neon Postgres connection as service environment variables.
- Added a small one-hour candidate session repository and Alembic migration so hosted interview progress survives backend restarts. Native and Docker development retain the in-memory session path.
- Applied the migration to Neon and verified session save, load, and delete. Render health and Neon readiness returned HTTP 200.
- Deployed commit `df3646a` to Render and pointed the Vercel frontend at it. Public browser smoke passed with live Gemini for text and PDF resumes, interviews, score updates, and clearing data. A direct API check confirmed a Neon session row was created and removed on deletion.
- Removed the Gemini secret from the superseded Vercel API project and redeployed it without that secret. Vercel CLI required an interactive project-name confirmation to pause that old project, so it remains online as a local-fallback endpoint; the frontend uses Render.
