import { SKILL_BY_NAME } from "./skills";
import { ROLE_BY_ID } from "./roles";
import type { Evaluation, GapItem, Profile, Question, QuestionType } from "./types";

const clamp = (value: number, min = 0, max = 100) => Math.min(max, Math.max(min, value));

const QUESTION_TYPES: QuestionType[] = ["conceptual", "technical", "scenario", "practical"];

const TEMPLATES: Record<QuestionType, (skill: string, role: string) => string> = {
  conceptual: (skill) => `Explain what ${skill} is for and when you would choose it over an alternative.`,
  technical: (skill) => `Describe how ${skill} works under the hood. Walk through one concrete mechanism.`,
  scenario: (skill, role) => `You are building a ${role} feature that depends on ${skill}. Walk through how you would apply it and what could go wrong.`,
  practical: (skill) => `Outline a small implementation that uses ${skill} correctly. Mention the key steps.`,
  project: (skill) => `You claimed project experience involving ${skill}. What was your specific contribution and one trade-off you made?`,
};

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  language: ["syntax", "type", "function", "runtime"],
  frontend: ["component", "state", "render", "props"],
  backend: ["endpoint", "request", "database", "api"],
  database: ["query", "index", "schema", "transaction"],
  data: ["dataset", "analysis", "visualization", "metric"],
  ml: ["model", "training", "features", "evaluation"],
  devops: ["deployment", "container", "pipeline", "environment"],
  security: ["threat", "vulnerability", "authentication", "mitigation"],
  soft: ["team", "communication", "example", "outcome"],
  concept: ["example", "trade-off", "when", "how"],
  tool: ["install", "configure", "use", "example"],
};

function makeQuestion(skill: string, roleTitle: string, type: QuestionType, index: number): Question {
  const def = SKILL_BY_NAME.get(skill);
  const category = def?.category ?? "concept";
  const keywords = [...new Set([skill.toLowerCase(), ...(CATEGORY_KEYWORDS[category] ?? [])])];
  return {
    id: `q${index}-${skill.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    skill,
    type,
    prompt: TEMPLATES[type](skill, roleTitle),
    rubric: [
      "Names the concept correctly",
      "Explains how it works",
      "Gives a concrete example",
      "Mentions a trade-off or limit",
    ],
    keywords,
  };
}

export function generateQuestions(roleId: string, gaps: GapItem[], limit = 4): Question[] {
  const role = ROLE_BY_ID.get(roleId);
  const roleTitle = role?.title ?? "software";
  const prioritized = [...gaps.filter((gap) => gap.state !== "matched")].sort((a, b) =>
    a.state === b.state ? b.weight - a.weight : a.state === "weak" ? -1 : 1,
  );
  const targets = prioritized.slice(0, limit);

  if (targets.length === 0) {
    return (role?.skills ?? []).slice(0, limit).map((req, index) =>
      makeQuestion(req.skill, roleTitle, "project", index),
    );
  }
  return targets.map((gap, index) =>
    makeQuestion(gap.skill, roleTitle, QUESTION_TYPES[index % QUESTION_TYPES.length], index),
  );
}

export function evaluateAnswer(question: Question, answer: string): Evaluation {
  const text = answer.toLowerCase();
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  const hits = question.keywords.filter((keyword) => text.includes(keyword)).length;

  const correctness = clamp(15 + 85 * (hits / question.keywords.length));
  const structureBonus = /(because|trade-?off|example|for instance|however|first|then)/i.test(answer) ? 15 : 0;
  const depth = clamp(10 + wordCount * 0.6 + structureBonus);
  const sentenceCount = (answer.match(/[.!?](\s|$)/g) ?? []).length;
  const clarity = clamp(30 + Math.min(40, sentenceCount * 8) + (wordCount >= 15 ? 10 : 0));

  const score = Math.round(0.5 * correctness + 0.3 * depth + 0.2 * clarity);
  const feedback =
    score >= 70
      ? "Solid answer. You covered the core idea; add a concrete example or trade-off to make it interview-ready."
      : score >= 40
        ? "Partial answer. The idea is there, but the explanation needs depth and a concrete example."
        : "Thin answer. Walk through the concept, how it works, and one example of using it.";

  return {
    questionId: question.id,
    skill: question.skill,
    score,
    dimensions: [
      { name: "Technical correctness", score: Math.round(correctness) },
      { name: "Depth", score: Math.round(depth) },
      { name: "Clarity", score: Math.round(clarity) },
    ],
    feedback,
  };
}

/** Fold one interview result back into the capability profile. */
export function applyAssessment(profile: Profile, evaluation: Evaluation): Profile {
  const def = SKILL_BY_NAME.get(evaluation.skill);
  const capabilities = profile.capabilities.map((cap) => ({ ...cap, evidence: [...cap.evidence] }));
  const existing = capabilities.find((cap) => cap.skill === evaluation.skill);

  const passed = evaluation.score >= 70;
  const partial = evaluation.score >= 40 && !passed;

  const proficiency = passed
    ? clamp(Math.max(existing?.proficiency ?? 2, evaluation.score >= 85 ? 4 : 3), 1, 5)
    : partial
      ? Math.min(existing?.proficiency ?? 2, 2)
      : 1;

  const updated = {
    skill: evaluation.skill,
    category: existing?.category ?? def?.category ?? "concept",
    proficiency,
    confidence: passed ? 0.9 : partial ? 0.7 : 0.6,
    status: passed ? ("assessed" as const) : ("weak" as const),
    evidence: [
      `Interview assessment: ${evaluation.score}% (${evaluation.dimensions.map((d) => `${d.name} ${d.score}`).join(", ")})`,
      ...(existing?.evidence ?? []),
    ],
    inferredFrom: existing?.inferredFrom,
  };

  if (existing) Object.assign(existing, updated);
  else capabilities.push(updated);

  // Passing an assessment promotes one-hop inferences again.
  if (passed) {
    for (const implication of def?.implies ?? []) {
      if (capabilities.some((cap) => cap.skill === implication.skill)) continue;
      const impliedDef = SKILL_BY_NAME.get(implication.skill);
      capabilities.push({
        skill: implication.skill,
        category: impliedDef?.category ?? "concept",
        proficiency: implication.strength >= 0.7 ? 2 : 1,
        confidence: Math.round((0.3 + 0.3 * implication.strength) * 100) / 100,
        status: "inferred",
        evidence: [`Inferred from assessed ${evaluation.skill}`],
        inferredFrom: [evaluation.skill],
      });
    }
  }

  return { ...profile, capabilities };
}
