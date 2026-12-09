import { SKILL_BY_NAME } from "./skills";
import { ROLE_BY_ID } from "./roles";
import type { GapItem, RoadmapStage } from "./types";

export function buildRoadmap(roleId: string, gaps: GapItem[]): RoadmapStage[] {
  const role = ROLE_BY_ID.get(roleId);
  const targets = gaps.filter((gap) => gap.state !== "matched").slice(0, 5);

  const stages: RoadmapStage[] = targets.map((gap) => {
    const def = SKILL_BY_NAME.get(gap.skill);
    return {
      title: gap.skill,
      description: def?.learn ?? `Close the ${gap.skill} gap with focused practice and a small deliverable.`,
      project:
        gap.state === "missing"
          ? `Build a tiny feature that uses ${gap.skill}, then write down what you learned.`
          : `Extend an existing project with ${gap.skill} and measure the improvement.`,
    };
  });

  stages.push({
    title: "Reassess readiness",
    description: `Run a short interview on the skills above to update your capability profile and your ${role?.title ?? "role"} score.`,
  });

  return stages;
}
