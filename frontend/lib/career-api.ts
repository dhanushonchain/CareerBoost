export type EvidenceItem = { text: string; evidence: string };
export type Capability = {
  skill: string;
  status: string;
  confidence: number;
  evidence: string;
  reason: string | null;
  proficiency: number | null;
  assessment_history: { score: number; mode: string }[];
};
export type Profile = {
  education: EvidenceItem[];
  projects: EvidenceItem[];
  experience: EvidenceItem[];
  certifications: EvidenceItem[];
  capabilities: Capability[];
  extraction_mode: string;
};
export type ScoreComponent = { score: number | null; weight: number; reason: string };
export type RoleMatch = {
  id: string;
  name: string;
  score: number;
  breakdown: Record<string, ScoreComponent>;
  matched: string[];
  inferred: string[];
  unknown: string[];
  critical_gaps: string[];
  explanation: string;
  evidence: string[];
};
export type RoadmapItem = { skill: string; priority: string; action: string; milestone: string };
export type Analysis = {
  session_id: string;
  profile: Profile;
  roles: RoleMatch[];
  roadmap: RoadmapItem[];
  roadmaps: Record<string, RoadmapItem[]>;
  roadmap_modes: Record<string, string>;
  notice: string;
};
export type Question = { id: string; skill: string; question: string; difficulty: string };
export type Interview = { interview_id: string; role_id: string; questions: Question[]; generation_mode: string };
export type Feedback = {
  technical_correctness: number;
  conceptual_understanding: number;
  score: number;
  feedback: string;
  improvements: string[];
  evaluation_mode: string;
  profile: Profile;
  roles: RoleMatch[];
  roadmap: RoadmapItem[];
  roadmaps: Record<string, RoadmapItem[]>;
  roadmap_modes: Record<string, string>;
  next_question: Question | null;
};

const base = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

async function checked<T>(response: Response): Promise<T> {
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail ?? "Request failed");
  return data as T;
}

export async function analyzeResume(text: string, file: File | null): Promise<Analysis> {
  const body = new FormData();
  if (file) body.append("resume_file", file);
  else body.append("resume_text", text);
  return checked<Analysis>(await fetch(`${base}/api/v1/analyze`, { method: "POST", body }));
}

export async function startInterview(sessionId: string, roleId: string): Promise<Interview> {
  return checked<Interview>(
    await fetch(`${base}/api/v1/sessions/${sessionId}/interviews/${roleId}`, { method: "POST" }),
  );
}

export async function submitAnswer(
  sessionId: string,
  interviewId: string,
  questionId: string,
  answer: string,
): Promise<Feedback> {
  return checked<Feedback>(
    await fetch(`${base}/api/v1/sessions/${sessionId}/interviews/${interviewId}/answers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question_id: questionId, answer }),
    }),
  );
}

export async function deleteSession(sessionId: string): Promise<void> {
  const response = await fetch(`${base}/api/v1/sessions/${sessionId}`, { method: "DELETE" });
  if (!response.ok) throw new Error("Could not clear the demo session");
}
