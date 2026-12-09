from threading import Lock
from time import time
from uuid import uuid4

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from starlette.concurrency import run_in_threadpool

from app.core.config import get_settings
from app.engines.assessment.evaluate import evaluate_answer
from app.engines.interview.session import adapt_next_question, make_questions, public_questions
from app.engines.matching.match import match_roles, roadmap_for
from app.engines.resume.extract import MAX_PDF_BYTES, MAX_TEXT_CHARS, extract_profile, pdf_to_text
from app.engines.roadmap.generate import build_roadmap
from app.repositories.candidate_sessions import (
    delete_candidate_session,
    load_candidate_session,
    save_candidate_session,
)
from app.schemas.career import (
    AnalysisResponse,
    AnswerFeedback,
    AnswerRequest,
    CandidateProfile,
    Capability,
    InterviewResponse,
)

router = APIRouter(prefix="/api/v1", tags=["career"])
_sessions: dict[str, dict] = {}
_lock = Lock()
MAX_SESSIONS = 100
SESSION_TTL_SECONDS = 3600


def _get_session(session_id: str) -> dict | None:
    if get_settings().persist_sessions:
        return load_candidate_session(session_id)
    session = _sessions.get(session_id)
    if session and time() - session["created_at"] > SESSION_TTL_SECONDS:
        _sessions.pop(session_id, None)
        return None
    return session


def _save_session(session_id: str, session: dict) -> None:
    if get_settings().persist_sessions:
        save_candidate_session(session_id, session)
    else:
        _sessions[session_id] = session


def _analysis(session_id: str, profile: CandidateProfile) -> AnalysisResponse:
    roles = match_roles(profile)
    roadmaps = {role.id: roadmap_for(role) for role in roles}
    best_roadmap, best_mode = build_roadmap(roles[0])
    roadmaps[roles[0].id] = best_roadmap
    return AnalysisResponse(
        session_id=session_id,
        profile=profile,
        roles=roles,
        roadmap=best_roadmap,
        roadmaps=roadmaps,
        roadmap_modes={role.id: best_mode if role.id == roles[0].id else "local" for role in roles},
        notice=(
            "Compatibility scores are heuristic career guidance, not hiring probabilities. "
            "Unknown skills mean missing evidence, not lack of ability."
        ),
    )


@router.post("/analyze", response_model=AnalysisResponse)
async def analyze(
    resume_text: str | None = Form(default=None),
    resume_file: UploadFile | None = File(default=None),
) -> AnalysisResponse:
    if bool(resume_text and resume_text.strip()) == bool(resume_file):
        raise HTTPException(status_code=400, detail="Provide either resume text or one PDF file")
    if resume_file:
        if resume_file.content_type != "application/pdf":
            raise HTTPException(status_code=415, detail="Only PDF files are supported")
        data = await resume_file.read(MAX_PDF_BYTES + 1)
        try:
            text = await run_in_threadpool(pdf_to_text, data)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
    else:
        text = resume_text or ""
        if len(text) > MAX_TEXT_CHARS:
            raise HTTPException(
                status_code=413, detail="Resume text exceeds the 50,000 character limit"
            )
    try:
        profile = await run_in_threadpool(extract_profile, text)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    session_id = str(uuid4())
    with _lock:
        if not get_settings().persist_sessions and len(_sessions) >= MAX_SESSIONS:
            _sessions.pop(next(iter(_sessions)))
        _save_session(
            session_id,
            {
                "profile": profile,
                "interviews": {},
                "created_at": time(),
            },
        )
    return await run_in_threadpool(_analysis, session_id, profile)


@router.post("/sessions/{session_id}/interviews/{role_id}", response_model=InterviewResponse)
def create_interview(session_id: str, role_id: str) -> InterviewResponse:
    with _lock:
        session = _get_session(session_id)
        if session is None:
            raise HTTPException(status_code=404, detail="Analysis session not found")
        role = next((role for role in match_roles(session["profile"]) if role.id == role_id), None)
        if role is None:
            raise HTTPException(status_code=404, detail="Role not found")
        profile_snapshot = session["profile"].model_copy(deep=True)
    questions, generation_mode = make_questions(role, profile_snapshot)
    with _lock:
        session = _get_session(session_id)
        if session is None:
            raise HTTPException(status_code=404, detail="Analysis session not found")
        interview_id = str(uuid4())
        session["interviews"][interview_id] = {
            "role_id": role_id,
            "questions": {question["id"]: question for question in questions},
            "answered": set(),
            "generation_mode": generation_mode,
        }
        _save_session(session_id, session)
    return InterviewResponse(
        interview_id=interview_id,
        role_id=role_id,
        questions=public_questions(questions),
        generation_mode=generation_mode,
    )


@router.delete("/sessions/{session_id}", status_code=204)
def delete_session(session_id: str) -> None:
    with _lock:
        if get_settings().persist_sessions:
            found = delete_candidate_session(session_id)
        else:
            found = _sessions.pop(session_id, None) is not None
        if not found:
            raise HTTPException(status_code=404, detail="Analysis session not found")


@router.post(
    "/sessions/{session_id}/interviews/{interview_id}/answers", response_model=AnswerFeedback
)
async def submit_answer(
    session_id: str, interview_id: str, payload: AnswerRequest
) -> AnswerFeedback:
    with _lock:
        session = _get_session(session_id)
        interview = session["interviews"].get(interview_id) if session else None
        if interview is None:
            raise HTTPException(status_code=404, detail="Interview session not found")
        question = interview["questions"].get(payload.question_id)
        if question is None:
            raise HTTPException(status_code=404, detail="Question not found")
        if payload.question_id in interview["answered"]:
            raise HTTPException(status_code=409, detail="Question already answered")
    evaluation = await run_in_threadpool(evaluate_answer, question, payload.answer)
    with _lock:
        if get_settings().persist_sessions:
            exists = _get_session(session_id) is not None
        else:
            exists = _get_session(session_id) is session
        if not exists:
            raise HTTPException(status_code=404, detail="Analysis session not found")
        if payload.question_id in interview["answered"]:
            raise HTTPException(status_code=409, detail="Question already answered")
        interview["answered"].add(payload.question_id)
        profile: CandidateProfile = session["profile"]
        skill = question["skill"]
        cap = next((item for item in profile.capabilities if item.skill == skill), None)
        history = {
            "question_id": payload.question_id,
            "score": evaluation["score"],
            "mode": evaluation["evaluation_mode"],
            "answer_excerpt": payload.answer[:200],
        }
        if cap is None:
            cap = Capability(
                skill=skill,
                status="assessed",
                confidence=0.4 if evaluation["evaluation_mode"] == "local rubric" else 0.6,
                evidence="Interview answer: " + payload.answer[:200],
            )
            profile.capabilities.append(cap)
        cap.assessment_history.append(history)
        cap.status = "assessed"
        cap.proficiency = min(70, evaluation["score"])
        next_question = adapt_next_question(interview, payload.question_id, evaluation["score"])
        roles = match_roles(profile)
        selected_id = interview["role_id"]
        profile_snapshot = profile.model_copy(deep=True)
        _save_session(session_id, session)
    role = next(item for item in roles if item.id == selected_id)
    roadmaps = {item.id: roadmap_for(item) for item in roles}
    selected_roadmap, selected_mode = await run_in_threadpool(build_roadmap, role)
    roadmaps[selected_id] = selected_roadmap
    return AnswerFeedback(
        **evaluation,
        profile=profile_snapshot,
        roles=roles,
        roadmap=selected_roadmap,
        roadmaps=roadmaps,
        roadmap_modes={
            item.id: selected_mode if item.id == selected_id else "local" for item in roles
        },
        next_question=next_question,
    )
