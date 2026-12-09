import json
from uuid import uuid4

import httpx
from pydantic import BaseModel, Field

from app.core.config import get_settings
from app.knowledge.load import load_knowledge
from app.providers.gemini import generate_structured
from app.schemas.career import CandidateProfile, QuestionPublic, RoleMatch

QUESTION_TEMPLATES = [
    "Explain how you would use {skill} in a project. What trade-offs would you consider?",
    "Describe a common mistake when working with {skill} and how you would diagnose it.",
    "A small team needs to add {skill} to an existing application. What steps would you take?",
    "How would you verify that a {skill} implementation works correctly?",
    "Tell me about a practical {skill} problem and how you would approach solving it.",
]


class Rubric(BaseModel):
    concepts: list[str] = Field(min_length=1, max_length=8)
    criteria: list[str] = Field(min_length=2, max_length=5)


class GeneratedQuestion(BaseModel):
    skill: str
    question: str = Field(min_length=15, max_length=500)
    difficulty: str
    rubric: Rubric


class GeneratedQuestions(BaseModel):
    questions: list[GeneratedQuestion] = Field(min_length=5, max_length=5)


def _llm_questions(role: RoleMatch, targets: list[str]) -> tuple[list[dict] | None, str | None]:
    settings = get_settings()
    system = (
        "Generate exactly five distinct career interview questions. Return JSON with a questions "
        "array; each item has skill, question, difficulty and rubric with concepts "
        "and criteria arrays. "
        "Focus only on the given target skills. Rubrics are private and must define "
        "what a good answer "
        "should demonstrate. Do not invent candidate experience."
    )
    user_content = json.dumps({"role": role.name, "target_skills": targets[:5]})
    if settings.gemini_api_key:
        generated = generate_structured(GeneratedQuestions, system, user_content, temperature=0.3)
        if generated is None or any(item.skill not in targets for item in generated.questions):
            return None, None
        return (
            [{"id": str(uuid4()), **item.model_dump()} for item in generated.questions],
            "gemini",
        )
    if not settings.llm_api_key:
        return None, None
    try:
        with httpx.Client(timeout=15) as client:
            response = client.post(
                settings.llm_base_url.rstrip("/") + "/chat/completions",
                headers={"Authorization": f"Bearer {settings.llm_api_key}"},
                json={
                    "model": settings.llm_model,
                    "temperature": 0.3,
                    "response_format": {"type": "json_object"},
                    "messages": [
                        {"role": "system", "content": system},
                        {
                            "role": "user",
                            "content": user_content,
                        },
                    ],
                },
            )
            response.raise_for_status()
            payload = json.loads(response.json()["choices"][0]["message"]["content"])
            generated = GeneratedQuestions.model_validate(payload)
            if any(item.skill not in targets for item in generated.questions):
                return None, None
            return (
                [{"id": str(uuid4()), **item.model_dump()} for item in generated.questions],
                "openai_compatible",
            )
    except (httpx.HTTPError, KeyError, ValueError, TypeError, IndexError):
        return None, None


def make_questions(role: RoleMatch, profile: CandidateProfile) -> tuple[list[dict], str]:
    role_data = next(
        item
        for item in load_knowledge("roles")
        if item["id"] == role.id  # type: ignore[index]
    )
    assessed_weak = [
        cap.skill
        for cap in profile.capabilities
        if cap.proficiency is not None and cap.proficiency < 60
    ]
    unassessed = [
        cap.skill
        for cap in profile.capabilities
        if cap.proficiency is None and cap.skill in role.matched
    ]
    targets = list(
        dict.fromkeys(
            assessed_weak + role.critical_gaps + role.unknown + role.inferred + unassessed
        )
    )
    if len(targets) < 5:
        targets += [
            skill
            for skill in list(role_data["required"]) + list(role_data["optional"])
            if skill not in targets
        ]
    generated, provider = _llm_questions(role, targets)
    if generated is not None:
        return generated, provider or "local"
    questions = []
    for index, skill in enumerate(targets[:5]):
        questions.append(
            {
                "id": str(uuid4()),
                "skill": skill,
                "question": QUESTION_TEMPLATES[index].format(skill=skill),
                "difficulty": "beginner" if index < 2 else "intermediate",
                "rubric": {
                    "concepts": [skill, "example", "trade-off", "test"],
                    "criteria": [
                        f"Explains a correct use of {skill}",
                        "Gives a concrete implementation or troubleshooting example",
                        "Describes validation, limitations, or trade-offs",
                    ],
                },
            }
        )
    return questions, "local"


def public_questions(questions: list[dict]) -> list[QuestionPublic]:
    return [QuestionPublic.model_validate(question) for question in questions]


def adapt_next_question(interview: dict, answered_id: str, score: float) -> QuestionPublic | None:
    questions = list(interview["questions"].values())
    index = next(i for i, question in enumerate(questions) if question["id"] == answered_id)
    if index + 1 >= len(questions):
        return None
    upcoming = questions[index + 1]
    if interview["generation_mode"] == "local":
        skill = upcoming["skill"]
        if score < 40:
            upcoming["difficulty"] = "beginner"
            upcoming["question"] = f"What is {skill}, and when would you use it? Give one example."
            upcoming["rubric"] = {
                "concepts": [skill, "example"],
                "criteria": [
                    f"Explains a correct basic use of {skill}",
                    "Gives a concrete example",
                ],
            }
        elif score >= 60:
            upcoming["difficulty"] = "advanced"
            upcoming["question"] = (
                f"Design a {skill} solution for a small team. Explain a trade-off and "
                "how you would test it."
            )
    return QuestionPublic.model_validate(upcoming)
