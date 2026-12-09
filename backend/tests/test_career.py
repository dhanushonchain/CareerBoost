import pymupdf
from fastapi.testclient import TestClient

from app.engines.interview.session import adapt_next_question
from app.engines.resume.extract import _supported_profile, extract_profile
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
