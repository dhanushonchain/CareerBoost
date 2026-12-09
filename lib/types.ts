export type SkillStatus =
  | "explicit"
  | "resume_supported"
  | "inferred"
  | "assessed"
  | "weak"
  | "unknown";

export interface Capability {
  skill: string;
  category: string;
  proficiency: number | null;
  confidence: number | null;
  status: SkillStatus;
  evidence: string[];
  inferredFrom?: string[];
}

export interface Profile {
  candidateId: string;
  rawText: string;
  capabilities: Capability[];
  createdAt: number;
}

export interface MatchComponents {
  technical: number;
  proficiency: number;
  experience: number;
  projects: number;
  transferable: number;
}

export interface RoleMatch {
  roleId: string;
  title: string;
  score: number;
  components: MatchComponents;
  mandatoryMissing: string[];
  explanation: string;
  matched: string[];
}

export type GapState = "matched" | "weak" | "missing";

export interface GapItem {
  skill: string;
  state: GapState;
  weight: number;
  note: string;
}

export type QuestionType =
  | "conceptual"
  | "technical"
  | "scenario"
  | "practical"
  | "project";

export interface Question {
  id: string;
  skill: string;
  type: QuestionType;
  prompt: string;
  rubric: string[];
  keywords: string[];
}

export interface Evaluation {
  questionId: string;
  skill: string;
  score: number;
  dimensions: { name: string; score: number }[];
  feedback: string;
}

export interface RoadmapStage {
  title: string;
  description: string;
  project?: string;
}
