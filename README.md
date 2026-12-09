# CareerBoost

**Discover your capabilities. Build your skills. Accelerate your career.**

CareerBoost is a working career intelligence MVP. Candidates can upload a PDF or paste resume text, inspect extracted education, projects, experience and skills, compare eight entry level roles, see evidence and skill gaps, answer five interview questions, receive feedback, and view recalculated scores and a learning roadmap.

## Run the demo

Requirements: Node.js 22+, npm, Python 3.12, and [uv](https://docs.astral.sh/uv/). PostgreSQL and Docker are **not required** for native startup.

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

## Gemini

The backend uses the official `google-genai` SDK. Set these in an ignored `backend/.env` file:

```sh
GEMINI_API_KEY=your-key
GEMINI_MODEL=gemini-2.5-flash
```

`gemini-2.5-flash` was verified against the available models for the configured key. Gemini generates structured resume facts, interview questions, rubric-based answer feedback, and practice actions for the current roadmap. Pydantic validates every structured response. Resume evidence must match the source text, generated questions must target selected skills, and roadmap suggestions must use the deterministic skill priorities. Final role compatibility scores are always calculated in backend code.

The UI labels each result as **Gemini**, **OpenAI-compatible**, or **Local fallback**. A Gemini error never displays a local result as Gemini. The local path remains available with no API key and when an AI response fails validation.

## Other AI provider

If `GEMINI_API_KEY` is unset, the previous OpenAI-compatible adapter can still be configured in `backend/.env`:

```sh
CAREERBOOST_LLM_API_KEY=your-key
CAREERBOOST_LLM_BASE_URL=https://api.openai.com/v1
CAREERBOOST_LLM_MODEL=gpt-4o-mini
```

That provider must support `/chat/completions` and JSON response format. Resume content and interview answers are sent to the configured AI provider when a key is present. Do not place any API key in `frontend/`.

## Docker Compose

On Apple Silicon or another Docker host:

```sh
cp backend/.env.example backend/.env
# Set GEMINI_API_KEY in backend/.env for live Gemini; leave it empty for local fallback.
docker compose up --build -d
docker compose ps
```

Open http://localhost:3000. Compose starts PostgreSQL, FastAPI, and Next.js. The backend receives `backend/.env` at runtime; the key is excluded from both build contexts. The frontend's public API URL is set at build time from `NEXT_PUBLIC_API_BASE_URL` (default `http://localhost:8000`). The browser calls that public URL, while containers can reach the backend as `http://backend:8000` on the Compose network. Change the public URL and allowed CORS origins for a different host. Use `docker compose down` to stop the stack.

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

## Hosted demo

- Frontend: https://frontend-tau-sage-20.vercel.app
- API: https://careerboost-api-yn5b.onrender.com/api/v1/health

The frontend is on Vercel and the FastAPI backend is on Render's free tier in Singapore. Render uses the `backend/` directory, runs `uv sync --locked --no-dev`, and starts Uvicorn. The backend receives `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-2.5-flash`, the pooled Neon Postgres URL as `CAREERBOOST_DATABASE_URL`, and explicit `CAREERBOOST_CORS_ORIGINS` as service environment variables. The frontend production build uses `NEXT_PUBLIC_API_BASE_URL` set to the Render API URL. Update both the frontend API URL and backend CORS origins when adding a custom domain. Never put database or Gemini credentials in the frontend.

The public browser smoke test can be run with `SMOKE_BASE_URL=https://frontend-tau-sage-20.vercel.app SMOKE_REQUIRE_GEMINI=1 npm run smoke` from `frontend/`. On Render, one-hour candidate sessions are saved in Neon and deleted when the candidate clears data. The `candidate_sessions` table is created with `cd backend && uv run alembic upgrade head` using `CAREERBOOST_DATABASE_URL` in the environment. Render's free instance may sleep after inactivity, making the first request slower. `/api/v1/ready` verifies Neon connectivity and `/api/v1/health` checks API liveness. The public demo still needs authentication, rate limits, and a privacy review before real candidate data is stored.

## How the MVP works

- A 5 MB, 20 page PDF limit and signature check guard parsing. Manual text is limited to 50,000 characters.
- The local skill knowledge base lives in `backend/app/knowledge/{skills,roles,relationships}.json`. Directional inferences retain source evidence.
- Role scores are deterministic and use 40% technical coverage, 20% proficiency, 20% experience relevance, 15% project relevance and 5% transferable capabilities. Weights for unavailable components are excluded and the remainder is renormalised. Gemini does not set scores.
- Scores are heuristic career guidance, not hiring probabilities. Resume absence is shown as missing evidence, not lack of ability.
- Native and Docker demo sessions live in backend process memory and expire after one hour. The Render demo uses a Neon table for one-hour sessions. Clearing data deletes the session. There is no account system.
- PostgreSQL, Alembic and CI foundation from the initial setup remain in the repository but are not needed for this sprint demo. `/api/v1/ready` checks optional PostgreSQL availability; `/api/v1/health` checks API liveness.

## Current limitations

Local extraction is rule based and can miss skills phrased outside the knowledge base. Local answer feedback checks rubric coverage and does not independently verify technical correctness. An AI assessment still does not verify practical competence. Native and Docker sessions vanish on restart; hosted Neon sessions expire after one hour. There is no authentication, per-candidate authorization, or rate limiting, so the hosted demo should use only sample resumes.
