# Security

Phase 1 uses explicit development CORS origins, server side database credentials, dependency lockfiles, and a readiness check that does not reveal connection details. Example credentials are local defaults only; replace them outside local development. The frontend receives only the public API base URL.

Resume text and interview answers will be untrusted. Later phases must validate PDF signature and size, cap requests and document processing resources, reject corrupted and encrypted files gracefully, and keep raw personal information out of logs. LLM prompts must separate instructions from candidate content; structured responses must pass schema validation. Add provider timeouts and bounded retries.

Before persistent candidate accounts or resumes are enabled, implement candidate level authorisation, retention and deletion, privacy aware logging, and end to end tests for access boundaries. Matching must exclude irrelevant personal characteristics. Never store real candidate resumes in this repository.

The hackathon MVP keeps candidate data only in process memory. Session IDs are random UUIDs and the UI can delete a session. Do not expose this demo service publicly without authentication, rate limiting and stronger request controls. If an LLM key is configured, resume text and answers are sent to that provider; configure only a trusted provider.

Gemini credentials are read from the server environment, and local `backend/.env` is ignored by Git and excluded from Docker build contexts. AI output passes Pydantic validation and source-evidence checks. Gemini failures are labelled as local fallback in API responses and the UI.
