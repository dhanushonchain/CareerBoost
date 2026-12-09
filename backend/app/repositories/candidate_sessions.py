"""Short-lived candidate sessions for the hosted demo."""

import json
from time import time

from sqlalchemy import text

from app.core.database import get_engine
from app.schemas.career import CandidateProfile

SESSION_TTL_SECONDS = 3600


def _encode(session: dict) -> str:
    interviews = {
        interview_id: {**interview, "answered": sorted(interview["answered"])}
        for interview_id, interview in session["interviews"].items()
    }
    return json.dumps(
        {
            "profile": session["profile"].model_dump(mode="json"),
            "interviews": interviews,
            "created_at": session["created_at"],
        }
    )


def _decode(data: dict) -> dict:
    return {
        "profile": CandidateProfile.model_validate(data["profile"]),
        "interviews": {
            interview_id: {**interview, "answered": set(interview["answered"])}
            for interview_id, interview in data["interviews"].items()
        },
        "created_at": data["created_at"],
    }


def save_candidate_session(session_id: str, session: dict) -> None:
    expires_at = int(session["created_at"] + SESSION_TTL_SECONDS)
    with get_engine().begin() as connection:
        connection.execute(
            text("DELETE FROM candidate_sessions WHERE expires_at < :now"), {"now": int(time())}
        )
        connection.execute(
            text("""INSERT INTO candidate_sessions (id, data, expires_at)
                 VALUES (CAST(:id AS uuid), CAST(:data AS jsonb), :expires_at)
                 ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data,
                 expires_at = EXCLUDED.expires_at"""),
            {"id": session_id, "data": _encode(session), "expires_at": expires_at},
        )


def load_candidate_session(session_id: str) -> dict | None:
    with get_engine().connect() as connection:
        data = connection.execute(
            text("""SELECT data FROM candidate_sessions
                 WHERE id = CAST(:id AS uuid) AND expires_at > :now"""),
            {"id": session_id, "now": int(time())},
        ).scalar_one_or_none()
    return _decode(data) if data else None


def delete_candidate_session(session_id: str) -> bool:
    with get_engine().begin() as connection:
        result = connection.execute(
            text("DELETE FROM candidate_sessions WHERE id = CAST(:id AS uuid)"),
            {"id": session_id},
        )
    return bool(result.rowcount)
