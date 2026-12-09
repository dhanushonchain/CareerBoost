# API

Base path: `/api/v1`. Interactive OpenAPI documentation is available at `/docs` while the backend runs.

## GET /api/v1/health

Returns HTTP 200 and `{"status":"ok","database":null}` when the API process is serving requests. It does not probe dependencies.

## GET /api/v1/ready

Runs `SELECT 1` against the configured database. Returns HTTP 200 with `{"status":"ready","database":"available"}` on success, or HTTP 503 with `{"status":"unavailable","database":"unavailable"}` on connection failure. It does not expose credentials or driver errors.

## MVP endpoints

- `POST /api/v1/analyze`: multipart form with exactly one of `resume_text` or `resume_file` (PDF). Returns profile, eight ranked role matches, roadmaps and session ID.
- `POST /api/v1/sessions/{session_id}/interviews/{role_id}`: returns five questions. Evaluation rubrics remain server side.
- `POST /api/v1/sessions/{session_id}/interviews/{interview_id}/answers`: JSON `{"question_id":"...","answer":"..."}`. Returns feedback, updated profile, role scores and roadmaps.
- `DELETE /api/v1/sessions/{session_id}`: removes the in-memory demo session.
