import { SKILLS, SKILL_BY_NAME, type SkillDef } from "./skills";
import { ROLES, type RoleDef } from "./roles";
import type { Capability, GapItem, Profile, RoleMatch } from "./types";

const clamp = (value: number, min = 0, max = 100) => Math.min(max, Math.max(min, value));

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const aliasPattern = (alias: string) => new RegExp(`(?<![a-z0-9])${escapeRegExp(alias)}(?![a-z0-9])`, "i");

const MATCHERS = SKILLS.map((def) => ({
  def,
  patterns: def.aliases.map(aliasPattern),
}));

const splitSentences = (text: string) =>
  text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 2);

const PROJECT_RE = /\b(project|built|develop|created|implement|designed|shipped|hackathon)\w*\b/i;
const EXPERIENCE_RE = /\b(experience|internship|intern|worked|company|role|years?|employment|job)\b/i;
const SENIORITY_RE = /\b(expert|advanced|senior|lead|years?|professional)\b/i;

interface FoundSkill {
  def: SkillDef;
  count: number;
  evidence: string[];
  projectish: boolean;
  experienceish: boolean;
}

export function analyzeResume(text: string): Profile {
  const sentences = splitSentences(text);
  const found = new Map<string, FoundSkill>();

  for (const { def, patterns } of MATCHERS) {
    for (const sentence of sentences) {
      if (!patterns.some((pattern) => pattern.test(sentence))) continue;
      const entry = found.get(def.name) ?? {
        def,
        count: 0,
        evidence: [],
        projectish: false,
        experienceish: false,
      };
      entry.count += 1;
      if (entry.evidence.length < 2) entry.evidence.push(sentence.slice(0, 220));
      if (PROJECT_RE.test(sentence)) entry.projectish = true;
      if (EXPERIENCE_RE.test(sentence)) entry.experienceish = true;
      found.set(def.name, entry);
    }
  }

  const capabilities = new Map<string, Capability>();

  for (const [name, entry] of found) {
    let proficiency = entry.count >= 4 ? 4 : entry.count >= 2 ? 3 : 2;
    if (entry.projectish) proficiency = Math.min(5, proficiency + 1);
    if (SENIORITY_RE.test(entry.evidence.join(" "))) proficiency = Math.min(5, proficiency + 1);

    capabilities.set(name, {
      skill: name,
      category: entry.def.category,
      proficiency,
      confidence: entry.projectish || entry.experienceish ? 0.85 : Math.min(0.95, 0.7 + 0.05 * entry.count),
      status: entry.projectish || entry.experienceish ? "resume_supported" : "explicit",
      evidence: entry.evidence,
    });
  }

  // One-hop inference: related capabilities supported by evidence, never treated as verified.
  const inferred = new Map<string, { from: string[]; strength: number }>();
  for (const capability of capabilities.values()) {
    const def = SKILL_BY_NAME.get(capability.skill);
    for (const implication of def?.implies ?? []) {
      if (capabilities.has(implication.skill)) continue;
      const entry = inferred.get(implication.skill) ?? { from: [], strength: 0 };
      entry.from.push(capability.skill);
      entry.strength = Math.max(entry.strength, implication.strength);
      inferred.set(implication.skill, entry);
    }
  }

  for (const [name, entry] of inferred) {
    const def = SKILL_BY_NAME.get(name);
    capabilities.set(name, {
      skill: name,
      category: def?.category ?? "concept",
      proficiency: entry.strength >= 0.7 ? 2 : 1,
      confidence: Math.round((0.3 + 0.3 * entry.strength) * 100) / 100,
      status: "inferred",
      evidence: [`Inferred from ${entry.from.join(", ")}`],
      inferredFrom: entry.from,
    });
  }

  const ordered = [...capabilities.values()].sort((a, b) => {
    const rank = (cap: Capability) => (cap.status === "inferred" ? 1 : 0);
    return rank(a) - rank(b) || b.confidence! - a.confidence! || a.skill.localeCompare(b.skill);
  });

  return {
    candidateId: `CB${Date.now().toString(36).toUpperCase()}`,
    rawText: text,
    capabilities: ordered,
    createdAt: Date.now(),
  };
}

export const capabilityMap = (profile: Profile) => new Map(profile.capabilities.map((cap) => [cap.skill, cap]));

const isVerified = (capability: Capability | undefined) =>
  capability?.status === "explicit" || capability?.status === "resume_supported" || capability?.status === "assessed";

export function matchRoles(profile: Profile): RoleMatch[] {
  const caps = capabilityMap(profile);
  const sentences = splitSentences(profile.rawText);
  const experienceText = sentences.filter((sentence) => EXPERIENCE_RE.test(sentence)).join(" ");
  const projectText = sentences.filter((sentence) => PROJECT_RE.test(sentence)).join(" ");

  const matches = ROLES.map((role) => {
    const totalWeight = role.skills.reduce((sum, req) => sum + req.weight, 0);
    let technicalWeighted = 0;
    let transferableWeighted = 0;
    const proficiencyScores: number[] = [];
    const matched: string[] = [];
    const mandatoryMissing: string[] = [];

    for (const req of role.skills) {
      const capability = caps.get(req.skill);
      if (req.mandatory && (!capability || !isVerified(capability))) mandatoryMissing.push(req.skill);

      if (!capability) continue;
      if (isVerified(capability)) {
        const meets = (capability.proficiency ?? 0) >= req.minProficiency;
        technicalWeighted += req.weight * (meets ? 1 : 0.6);
        proficiencyScores.push(clamp(((capability.proficiency ?? 0) / req.minProficiency) * 100));
        matched.push(req.skill);
      } else if (capability.status === "weak") {
        technicalWeighted += req.weight * 0.3;
      } else {
        technicalWeighted += req.weight * 0.45;
        transferableWeighted += req.weight;
      }
    }

    const technical = clamp((technicalWeighted / totalWeight) * 100);
    const proficiency = proficiencyScores.length
      ? proficiencyScores.reduce((sum, score) => sum + score, 0) / proficiencyScores.length
      : 0;

    const experienceHits = role.keywords.filter((keyword) => experienceText.toLowerCase().includes(keyword)).length;
    const experience = clamp(40 + experienceHits * 12, 0, 90);

    const projectHits = role.skills.filter((req) => projectText.toLowerCase().includes(req.skill.toLowerCase())).length;
    const projects = clamp(30 + (projectHits / role.skills.length) * 70);

    const transferable = clamp((transferableWeighted / totalWeight) * 100);

    const score = Math.round((0.4 * technical + 0.2 * proficiency + 0.2 * experience + 0.15 * projects + 0.05 * transferable) * 10) / 10;

    const topMatched = matched.slice(0, 3);
    const nextGap = mandatoryMissing[0] ?? role.skills.find((req) => !caps.has(req.skill))?.skill;
    const explanation = [
      topMatched.length ? `Evidence supports ${topMatched.join(", ")}.` : "Limited direct evidence for this role's core skills.",
      nextGap ? `Assessing ${nextGap} would sharpen this match.` : "Your evidence covers every core requirement.",
    ].join(" ");

    return { roleId: role.id, title: role.title, score, components: { technical, proficiency, experience, projects, transferable }, mandatoryMissing, explanation, matched };
  });

  return matches.sort((a, b) => b.score - a.score);
}

export function analyzeGaps(profile: Profile, role: RoleDef): GapItem[] {
  const caps = capabilityMap(profile);
  return role.skills
    .map((req) => {
      const capability = caps.get(req.skill);
      if (!capability) {
        return { skill: req.skill, state: "missing" as const, weight: req.weight, note: "No evidence yet. Learn it or assess it in an interview." };
      }
      const proficient = capability.proficiency ?? 0;
      if (capability.status === "weak" || !isVerified(capability) || proficient < req.minProficiency) {
        return {
          skill: req.skill,
          state: "weak" as const,
          weight: req.weight,
          note: `Evidence suggests proficiency ${proficient || "unknown"}, role expects ${req.minProficiency}. A targeted assessment would clarify it.`,
        };
      }
      return { skill: req.skill, state: "matched" as const, weight: req.weight, note: `Supported with proficiency ${proficient} (role expects ${req.minProficiency}).` };
    })
    .sort((a, b) => b.weight - a.weight);
}
