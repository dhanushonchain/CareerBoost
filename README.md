# CareerBoost

**Discover your capabilities. Build your skills. Accelerate your career.**

CareerBoost is a working career intelligence MVP. Candidates can upload a PDF or paste resume text, inspect extracted education, projects, experience and skills, compare eight entry level roles, see evidence and skill gaps, answer five interview questions, receive feedback, and view recalculated scores and a learning roadmap.

## Run the demo

Requirements: Node.js 22+, npm, Python 3.12, and [uv](https://docs.astral.sh/uv/). PostgreSQL and Docker are **not required** for the MVP.

The remote's original Next.js starter remains at the repository root. Run the CareerBoost MVP from `frontend/`.

```sh
cd backend
uv sync --locked --extra dev --python 3.12
uv run uvicorn app.main:app --reload
```

In another terminal:

```sh
cd frontend
npm ci
npm run dev
```

Open **http://localhost:3000**. Use the sample resume button for a quick walkthrough, or provide your own text or PDF. The API is at **http://localhost:8000** and OpenAPI docs at **http://localhost:8000/docs**. Set `NEXT_PUBLIC_API_BASE_URL` in `frontend/.env.local` if the API runs elsewhere.

## AI provider

The app works without an API key using local evidence extraction, a role-specific question bank, and a clearly labelled local rubric check. For AI structured extraction, question generation and rubric evaluation, set these server-side values in `backend/.env`:

```sh
CAREERBOOST_LLM_API_KEY=your-key
CAREERBOOST_LLM_BASE_URL=https://api.openai.com/v1
CAREERBOOST_LLM_MODEL=gpt-4o-mini
```

The provider must support an OpenAI-compatible `/chat/completions` API and JSON response format. Resume content and interview answers are sent to the configured provider when a key is present. Invalid or unavailable provider responses fall back to local mode. Do not place the key in `frontend/`.

## Checks

```sh
cd backend
uv run ruff check .
uv run ruff format --check .
uv run pytest
```

```sh
cd frontend
npm run lint
npm run typecheck
npm run build
npm run smoke
```

`npm run smoke` uses local Google Chrome and expects both servers to be running. Set `CAREERBOOST_TEST_PDF=/path/to/test.pdf` to include browser PDF upload.

## How the MVP works

- A 5 MB, 20 page PDF limit and signature check guard parsing. Manual text is limited to 50,000 characters.
- The local skill knowledge base lives in `backend/app/knowledge/{skills,roles,relationships}.json`. Directional inferences retain source evidence.
- Role scores are deterministic and use 40% technical coverage, 20% proficiency, 20% experience relevance, 15% project relevance and 5% transferable capabilities. Weights for unavailable components are excluded and the remainder is renormalised.
- Scores are heuristic career guidance, not hiring probabilities. Resume absence is shown as missing evidence, not lack of ability.
- Demo sessions live in backend process memory and expire after one hour. Clearing data deletes the session; restarting the backend clears all sessions. There is no account system or persistent candidate storage.
- PostgreSQL, Alembic and CI foundation from the initial setup remain in the repository but are not needed for this sprint demo. `/api/v1/ready` checks optional PostgreSQL availability; `/api/v1/health` checks API liveness.

## Current limitations

Local extraction is rule based and can miss skills phrased outside the knowledge base. Local answer feedback checks rubric coverage and does not independently verify technical correctness. With an AI key, output is schema validated and resume evidence must match source text, but an AI assessment still does not verify practical competence. In-memory sessions are suitable for a local demo, not public multi-user deployment.
