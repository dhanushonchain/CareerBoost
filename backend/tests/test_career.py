import pymupdf
import pytest
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.engines.assessment.evaluate import evaluate_answer
from app.engines.interview.session import adapt_next_question, make_questions
from app.engines.matching.match import match_roles
from app.engines.resume.extract import _supported_profile, extract_profile, pdf_to_text
from app.engines.roadmap.generate import build_roadmap
from app.main import app

RESUME = """Education
B.Tech in Computer Science, Example University
Projects
Built a React.js dashboard using TypeScript and PostgreSQL.
Experience
Intern: developed a Django API with Git.
Skills
React.js, Django, Git, PostgreSQL
"""


def test_directional_inference_and_evidence() -> None:
    profile = extract_profile(RESUME)
    skills = {cap.skill: cap for cap in profile.capabilities}
    assert skills["react"].status == "explicit"
    assert skills["javascript"].status == "inferred"
    assert skills["python"].status == "inferred"
    assert "Django" in skills["python"].evidence
    assert skills["sql"].status == "inferred" or skills["sql"].status == "explicit"
    assert "github" not in skills
    python_only = {cap.skill for cap in extract_profile("Skills\nPython").capabilities}
    assert "django" not in python_only


def test_ai_output_must_match_resume_evidence() -> None:
    profile = _supported_profile(
        {
            "education": [{"text": "Invented PhD", "evidence": "B.Tech Computer Science"}],
            "capabilities": [
                {
                    "skill": "react",
                    "status": "explicit",
                    "confidence": 1,
                    "evidence": "Built a React app",
                },
                {
                    "skill": "django",
                    "status": "explicit",
                    "confidence": 1,
                    "evidence": "Built a React app",
                },
            ],
        },
        "B.Tech Computer Science\nBuilt a React app",
    )
    assert profile.education[0].text == "B.Tech Computer Science"
    assert [cap.skill for cap in profile.capabilities] == ["react"]


def test_full_text_flow_and_hidden_rubric() -> None:
    with TestClient(app) as client:
        analysis = client.post("/api/v1/analyze", data={"resume_text": RESUME})
        assert analysis.status_code == 200
        data = analysis.json()
        assert len(data["roles"]) == 8
        assert data["profile"]["education"]
        assert data["profile"]["projects"]
        assert data["profile"]["experience"]
        role = data["roles"][0]
        assert role["matched"]
        assert role["unknown"]
        assert 0 <= role["score"] <= 100
        assert role["breakdown"]["proficiency"]["score"] is None
        interview = client.post(f"/api/v1/sessions/{data['session_id']}/interviews/{role['id']}")
        assert interview.status_code == 200
        questions = interview.json()["questions"]
        assert len(questions) == 5
        assert "rubric" not in questions[0]
        sample_answer = f"I would use {questions[0]['skill']} in a project example, then test it."
        answer = client.post(
            f"/api/v1/sessions/{data['session_id']}/interviews/{interview.json()['interview_id']}/answers",
            json={
                "question_id": questions[0]["id"],
                "answer": sample_answer,
            },
        )
        assert answer.status_code == 200
        feedback = answer.json()
        assert feedback["evaluation_mode"] == "local rubric"
        assert feedback["profile"]["capabilities"]
        updated_role = next(item for item in feedback["roles"] if item["id"] == role["id"])
        assert updated_role["score"] != role["score"]
        assert feedback["roles"][0]["breakdown"]["proficiency"]["score"] is not None or any(
            item["breakdown"]["proficiency"]["score"] is not None for item in feedback["roles"]
        )
        duplicate = client.post(
            f"/api/v1/sessions/{data['session_id']}/interviews/{interview.json()['interview_id']}/answers",
            json={"question_id": questions[0]["id"], "answer": "Another attempt"},
        )
        assert duplicate.status_code == 409


def test_pdf_and_invalid_upload() -> None:
    document = pymupdf.open()
    page = document.new_page()
    page.insert_text((50, 50), RESUME)
    pdf = document.tobytes()
    document.close()
    encrypted_document = pymupdf.open()
    encrypted_document.new_page()
    encrypted_pdf = encrypted_document.tobytes(
        encryption=pymupdf.PDF_ENCRYPT_AES_256,
        owner_pw="owner",
        user_pw="user",
    )
    encrypted_document.close()
    with TestClient(app) as client:
        good = client.post(
            "/api/v1/analyze", files={"resume_file": ("resume.pdf", pdf, "application/pdf")}
        )
        bad = client.post(
            "/api/v1/analyze",
            files={"resume_file": ("fake.pdf", b"not a pdf", "application/pdf")},
        )
        empty = client.post("/api/v1/analyze", data={"resume_text": "  "})
        encrypted = client.post(
            "/api/v1/analyze",
            files={"resume_file": ("locked.pdf", encrypted_pdf, "application/pdf")},
        )
    assert good.status_code == 200
    assert bad.status_code == 400
    assert empty.status_code == 400
    assert encrypted.status_code == 400
    assert "Encrypted" in encrypted.json()["detail"]


def test_request_size_limit() -> None:
    with TestClient(app) as client:
        response = client.post(
            "/api/v1/analyze",
            data={"resume_text": "Python"},
            headers={"Content-Length": str(7 * 1024 * 1024)},
        )
    assert response.status_code == 413


def test_pdf_size_page_and_empty_restrictions() -> None:
    with pytest.raises(ValueError, match="5 MB"):
        pdf_to_text(b"%PDF-" + b"x" * (5 * 1024 * 1024))
    document = pymupdf.open()
    for _ in range(21):
        document.new_page()
    with pytest.raises(ValueError, match="20 page"):
        pdf_to_text(document.tobytes())
    document.close()
    empty_document = pymupdf.open()
    empty_document.new_page()
    with pytest.raises(ValueError, match="no extractable text"):
        pdf_to_text(empty_document.tobytes())
    empty_document.close()


def test_next_local_question_adapts_to_weak_answer() -> None:
    questions = [
        {"id": "first", "skill": "python", "question": "First question", "difficulty": "beginner"},
        {
            "id": "second",
            "skill": "sql",
            "question": "Original question",
            "difficulty": "intermediate",
            "rubric": {"concepts": ["sql"], "criteria": ["Correct use", "Example"]},
        },
    ]
    interview = {
        "questions": {question["id"]: question for question in questions},
        "generation_mode": "local",
    }
    next_question = adapt_next_question(interview, "first", 20)
    assert next_question is not None
    assert next_question.difficulty == "beginner"
    assert "What is sql" in next_question.question
    assert interview["questions"]["second"]["rubric"]["concepts"] == ["sql", "example"]


def test_unavailable_gemini_is_explicitly_local(monkeypatch) -> None:
    from app.engines.assessment import evaluate as assessment_module
    from app.engines.interview import session as interview_module
    from app.engines.resume import extract as resume_module
    from app.engines.roadmap import generate as roadmap_module

    monkeypatch.setenv("GEMINI_API_KEY", "invalid-test-key")
    get_settings.cache_clear()
    for module in (assessment_module, interview_module, resume_module, roadmap_module):
        monkeypatch.setattr(module, "generate_structured", lambda *args, **kwargs: None)
    profile = extract_profile(RESUME)
    assert profile.extraction_mode == "local"
    role = match_roles(profile)[0]
    score_before = role.score
    questions, question_mode = make_questions(role, profile)
    assert question_mode == "local"
    assert evaluate_answer(questions[0], "I would test a simple example.")["evaluation_mode"] == (
        "local rubric"
    )
    roadmap, roadmap_mode = build_roadmap(role)
    assert roadmap and roadmap_mode == "local"
    assert match_roles(profile)[0].score == score_before


def test_clearing_session_removes_candidate_data() -> None:
    with TestClient(app) as client:
        analysis = client.post("/api/v1/analyze", data={"resume_text": RESUME}).json()
        session_id = analysis["session_id"]
        deleted = client.delete(f"/api/v1/sessions/{session_id}")
        retry = client.post(
            f"/api/v1/sessions/{session_id}/interviews/{analysis['roles'][0]['id']}"
        )
    assert deleted.status_code == 204
    assert retry.status_code == 404


def test_gemini_roadmap_cannot_change_skills_or_priorities(monkeypatch) -> None:
    from app.engines.roadmap import generate as roadmap_module

    role = match_roles(extract_profile(RESUME))[0]
    baseline, _ = build_roadmap(role)
    suggested = roadmap_module.SuggestedRoadmap(
        items=[
            roadmap_module.SuggestedAction(
                skill=item.skill,
                action=f"Build a small {item.skill} project and explain its design.",
                milestone=f"Demonstrate and test the {item.skill} project.",
            )
            for item in baseline
        ]
    )
    monkeypatch.setattr(roadmap_module, "generate_structured", lambda *args, **kwargs: suggested)
    enhanced, mode = build_roadmap(role)
    assert mode == "gemini"
    assert [(item.skill, item.priority) for item in enhanced] == [
        (item.skill, item.priority) for item in baseline
    ]
    suggested.items[0].action = "Take a course at https://example.com for this skill."
    fallback, mode = build_roadmap(role)
    assert mode == "local" and fallback == baseline
