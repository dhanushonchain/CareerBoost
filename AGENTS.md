# CareerBoost development rules

CareerBoost is a modular monolith: Next.js in `frontend/`, FastAPI in `backend/`, PostgreSQL for persistence, and independently testable engines under `backend/app/engines/`.

## Architecture

- Keep HTTP handling in `app/api`, configuration and database dependencies in `app/core`, persistence in `app/repositories`, validated contracts in `app/schemas`, and business logic in engines.
- SkillGraph owns capability extraction and evidence mapping. The matching engine owns deterministic, versioned scoring. InterviewIQ asks questions; SkillAssess evaluates against a rubric; CareerPath creates roadmaps.
- Assessment updates add evidence to the candidate profile and recalculate scores. Never retrain a model automatically.
- Add tables and migrations with the feature that uses them. Do not fill package boundaries with fake implementations.

## Required product invariants

- Preserve PDF and manual resume input, education/skills/projects/experience extraction, comparison against at least three roles, matched/missing skill views, explainable scores, and interview questions as the product develops.
- Every capability needs supporting evidence. Distinguish unknown from weak or missing. Directional skill relationships must never be reversed without an explicit edge.
- Final role scores are deterministic. LLM output is untrusted and cannot assign final scores or invent experience.
- Exclude irrelevant personal characteristics from role matching.

## Working rules

- Use environment variables for credentials, never commit secrets or candidate resumes, and avoid logging raw personal data.
- Validate external input and structured AI output; limit uploads, requests, retries, and timeouts in their feature phases.
- Add candidate level authorisation before persistent multi-user access and support data deletion before real candidate data is stored.
- Write tests for critical business logic. Run backend lint, formatting, tests, migrations, frontend lint, type checking, and build before claiming completion.
- Keep `docs/ROADMAP.md` and `docs/DEVELOPMENT_LOG.md` current with each phase.
- Do not push without explicit user approval. Do not add remotes, rewrite history, or modify global Git identity.

## Existing root Next.js starter

The remote repository's initial commit contains a Next.js starter at the repository root. It remains in place to preserve existing files; the CareerBoost MVP runs from `frontend/`. Before changing that starter, consult its installed Next.js documentation for version-specific APIs and heed upgrade notices.
