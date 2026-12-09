# Architecture

CareerBoost is a modular monolith. The browser talks to a versioned FastAPI API. Domain engines stay independently testable. The hackathon MVP keeps temporary sessions in memory and uses local JSON knowledge; optional structured AI calls use the official Gemini SDK, with the earlier OpenAI-compatible adapter available when Gemini is unset. PostgreSQL is retained for a later persistence phase.

```mermaid
flowchart LR
  Browser[Next.js browser app] --> API[FastAPI /api/v1]
  API --> Engines[Domain engines]
  API --> Core[Configuration and database]
  API --> Sessions[(In-memory demo sessions)]
  Engines --> Knowledge[Skill and role knowledge]
  Engines --> Providers[Optional LLM adapter]
  Core --> DB[(Optional PostgreSQL readiness)]
```

## Intelligence pipeline

```mermaid
flowchart LR
  Input[PDF or manual text] --> Resume[Document processing]
  Resume --> Extract[Structured extraction]
  Extract --> Graph[SkillGraph capability profile]
  Graph --> Match[Deterministic role matching]
  Match --> Gap[Skill gap analysis]
  Gap --> Interview[InterviewIQ]
  Gap --> Roadmap[CareerPath roadmap]
```

## Assessment feedback

```mermaid
flowchart LR
  Interview[Interview session] --> Answer[Candidate answer]
  Answer --> Assess[SkillAssess rubric evaluation]
  Assess --> Evidence[Append assessment evidence]
  Evidence --> Profile[Update capability profile]
  Profile --> Scores[Recalculate role scores]
  Scores --> Gap[Refresh gaps and roadmap]
  Gap --> Interview
```

Assessment updates evidence and triggers deterministic recalculation. It never automatically retrains an AI model. AI assessed knowledge stays distinct from independently verified practical competence.

## Planned data model

Feature phases will introduce `users`, `resumes`, `education`, `experiences`, `projects`, `skills`, `skill_aliases`, `skill_relationships`, `candidate_skills`, `skill_evidence`, `job_roles`, `role_skills`, `role_matches`, `interview_sessions`, `interview_questions`, `interview_answers`, `assessments`, and `learning_roadmaps`. Use UUID primary keys where appropriate, foreign keys, indexes, constraints, and migrations. Phase 1 introduces only Alembic's version table.

Persistent candidate capability records will include candidate and canonical skill IDs, name, category, nullable proficiency and confidence, source, evidence, assessment history, status, and timestamps. The hackathon MVP currently keeps a simplified version in memory; a later persistent version should retain append-only evidence history.

## Role scoring design

Initial heuristic: `0.40T + 0.20P + 0.20E + 0.15R + 0.05C`, where all components are normalised to 0–100. Components represent technical skill coverage, proficiency, experience relevance, project relevance, and transferable capabilities. Keep weights configurable and versioned, evaluate mandatory requirements separately, report insufficient evidence explicitly, and avoid counting one evidence item twice. The scoring engine arrives in Phase 4.
