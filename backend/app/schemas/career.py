from pydantic import BaseModel, Field


class EvidenceItem(BaseModel):
    text: str
    evidence: str


class Capability(BaseModel):
    skill: str
    status: str
    confidence: float = Field(ge=0, le=1)
    evidence: str
    reason: str | None = None
    proficiency: float | None = Field(default=None, ge=0, le=100)
    assessment_history: list[dict] = Field(default_factory=list)


class CandidateProfile(BaseModel):
    education: list[EvidenceItem] = Field(default_factory=list)
    projects: list[EvidenceItem] = Field(default_factory=list)
    experience: list[EvidenceItem] = Field(default_factory=list)
    certifications: list[EvidenceItem] = Field(default_factory=list)
    capabilities: list[Capability] = Field(default_factory=list)
    extraction_mode: str = "local"


class ScoreComponent(BaseModel):
    score: float | None
    weight: float
    reason: str


class RoleMatch(BaseModel):
    id: str
    name: str
    score: float
    breakdown: dict[str, ScoreComponent]
    matched: list[str]
    inferred: list[str]
    unknown: list[str]
    critical_gaps: list[str]
    explanation: str
    evidence: list[str]


class RoadmapItem(BaseModel):
    skill: str
    priority: str
    action: str
    milestone: str


class AnalysisResponse(BaseModel):
    session_id: str
    profile: CandidateProfile
    roles: list[RoleMatch]
    roadmap: list[RoadmapItem]
    roadmaps: dict[str, list[RoadmapItem]]
    roadmap_modes: dict[str, str]
    notice: str


class QuestionPublic(BaseModel):
    id: str
    skill: str
    question: str
    difficulty: str


class InterviewResponse(BaseModel):
    interview_id: str
    role_id: str
    questions: list[QuestionPublic]
    generation_mode: str


class AnswerRequest(BaseModel):
    question_id: str
    answer: str = Field(min_length=3, max_length=10000)


class AnswerFeedback(BaseModel):
    technical_correctness: float
    conceptual_understanding: float
    score: float
    feedback: str
    improvements: list[str]
    evaluation_mode: str
    profile: CandidateProfile
    roles: list[RoleMatch]
    roadmap: list[RoadmapItem]
    roadmaps: dict[str, list[RoadmapItem]]
    roadmap_modes: dict[str, str]
    next_question: QuestionPublic | None = None
