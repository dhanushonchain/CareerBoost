import Link from "next/link";
import {
  ArrowRightIcon,
  BrandMark,
  FileTextIcon,
  GitBranchIcon,
  LayersIcon,
  MessageSquareIcon,
  SlidersIcon,
  TargetIcon,
} from "@/components/Icons";
import { ScoreBar, StatusDot } from "@/components/ui";
import { LandingDemo } from "@/components/LandingDemo";
import { ROLES } from "@/lib/roles";

const CAPABILITIES = [
  {
    title: "Hidden capability detection",
    body: "Infers supported capabilities from adjacent skills and project context, with confidence scores and source evidence.",
    Icon: LayersIcon,
  },
  {
    title: "Explainable role matching",
    body: "Ranks roles using weighted scores across technical coverage, proficiency, experience, projects, and transferable skills.",
    Icon: TargetIcon,
  },
  {
    title: "Weighted gap analysis",
    body: "Separates matched, weak, and missing requirements for each role, ordered by skill weight and mandatory rules.",
    Icon: SlidersIcon,
  },
  {
    title: "Rubric-based interviews",
    body: "Targets weak or missing skills with technical and scenario questions scored on correctness, depth, and clarity.",
    Icon: MessageSquareIcon,
  },
  {
    title: "Live profile reassessment",
    body: "Folds interview results back into your capability profile and recalculates every role match immediately.",
    Icon: FileTextIcon,
  },
  {
    title: "Staged learning roadmap",
    body: "Generates an ordered sequence of gaps to close, paired with a concrete deliverable and reassessment check.",
    Icon: GitBranchIcon,
  },
];

const LOOP = [
  ["Understand", "Parse experience, projects, and explicit skills from plain resume text"],
  ["Discover", "Separate resume-backed claims from inferred one-hop capabilities"],
  ["Connect", "Map dependencies across 80+ technical and foundational skills"],
  ["Match", "Score fit across benchmark roles with transparent component weights"],
  ["Assess", "Evaluate weak areas through targeted rubric-graded prompts"],
  ["Improve", "Build a project roadmap and re-run role scoring after practice"],
];

const PREVIEW_GRAPH = [
  { source: "Python", target: "REST APIs", status: "Assessed", tone: "good" as const, meta: "w·22" },
  { source: "React", target: "TypeScript", status: "Resume-supported", tone: "info" as const, meta: "w·12" },
  { source: "Docker", target: "CI/CD", status: "Weak gap", tone: "warn" as const, meta: "w·12" },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-line bg-deep">
        <nav className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-6 md:px-8">
          <Link href="/" className="flex items-center gap-2.5 text-[17px] font-medium tracking-[-0.01em] text-foreground">
            <BrandMark className="text-foreground" />
            <span>CareerBoost</span>
          </Link>
          <div className="hidden items-center gap-8 text-sm text-secondary md:flex">
            <a href="#features" className="transition-colors duration-150 hover:text-foreground">
              Capabilities
            </a>
            <a href="#how" className="transition-colors duration-150 hover:text-foreground">
              How it works
            </a>
            <a href="#roles" className="transition-colors duration-150 hover:text-foreground">
              Roles
            </a>
          </div>
          <Link
            href="/app"
            className="inline-flex h-9 items-center rounded-lg bg-foreground px-4 text-sm font-medium text-deep transition-[background-color,transform] duration-150 hover:bg-foreground/90 active:scale-[0.98]"
          >
            Open app
          </Link>
        </nav>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-[1280px] px-6 pb-20 pt-16 md:px-8 md:pb-24 md:pt-24">
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="animate-enter">
              <h1 className="text-[36px] font-medium leading-[1.06] tracking-[-0.03em] text-foreground md:text-[56px]">
                See what your resume proves and where the gaps are
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-[28px] text-secondary">
                CareerBoost extracts verified and inferred capabilities from your resume, scores fit across eight
                technical roles with weighted breakdowns, and runs rubric-graded interviews on what is missing.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/app"
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-foreground px-5 text-sm font-medium text-deep transition-[background-color,transform] duration-150 hover:bg-foreground/90 active:scale-[0.98]"
                >
                  <span>Analyse resume</span>
                  <ArrowRightIcon />
                </Link>
                <a
                  href="#how"
                  className="inline-flex h-11 items-center rounded-lg border border-line-strong bg-raised px-5 text-sm font-medium text-foreground shadow-[inset_0_1px_0_rgba(218,241,222,0.1)] transition-[background-color,border-color,transform] duration-150 hover:bg-raised/80 active:scale-[0.98]"
                >
                  How scoring works
                </a>
              </div>
              <p className="mt-6 font-mono text-xs text-muted">
                8 roles · 80+ skills · deterministic scoring · no API keys
              </p>
            </div>

            <div className="rounded-2xl border border-line bg-surface p-6">
              <div className="flex items-start justify-between gap-4 border-b border-line pb-5">
                <div>
                  <p className="text-xs text-muted">Top role match</p>
                  <p className="mt-1 text-lg font-medium text-foreground">Backend Developer</p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-[28px] font-medium leading-none tabular text-foreground">81.8%</p>
                  <p className="mt-1 text-xs text-muted">Readiness score</p>
                </div>
              </div>

              <div className="mt-5 rounded-lg border border-line bg-deep p-4">
                <div className="mb-3 flex items-center justify-between text-xs text-muted">
                  <span>SkillGraph inference sample</span>
                  <span className="font-mono tabular">1-hop links</span>
                </div>
                <div className="space-y-2.5">
                  {PREVIEW_GRAPH.map((edge) => (
                    <div
                      key={edge.target}
                      className="flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2 text-foreground">
                        <StatusDot tone={edge.tone} />
                        <span className="truncate font-medium">{edge.source}</span>
                        <span className="text-muted" aria-hidden="true">
                          →
                        </span>
                        <span className="truncate text-secondary">{edge.target}</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="text-muted">{edge.status}</span>
                        <span className="font-mono tabular text-secondary">{edge.meta}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <ScoreBar label="Technical skills" value={90} highlight />
                <ScoreBar label="Project relevance" value={85} />
                <ScoreBar label="Transferable skills" value={80} />
                <ScoreBar label="Skill proficiency" value={75} />
                <ScoreBar label="Experience relevance" value={70} />
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-xs text-muted">
                <span>4 matched · 1 weak · 0 mandatory missing</span>
                <span className="font-mono tabular">w·100</span>
              </div>
            </div>
          </div>
        </section>

        <section id="demo" className="border-t border-line py-20 md:py-24">
          <div className="mx-auto max-w-[1280px] px-6 md:px-8">
            <div className="max-w-2xl">
              <h2 className="text-[28px] font-medium leading-[1.15] tracking-[-0.02em] text-foreground md:text-[36px]">
                Try the engine before you trust it
              </h2>
              <p className="mt-3 text-base leading-6 text-secondary">
                Edit the sample resume and watch capabilities, inferences, and role rankings update live.
              </p>
            </div>

            <div className="mt-12 grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
              <LandingDemo />
              <div className="space-y-6 lg:pl-4">
                <div className="border-t border-line pt-5">
                  <h3 className="text-base font-medium text-foreground">Deterministic match score</h3>
                  <p className="mt-2 text-sm leading-6 text-secondary">
                    No LLM decides your percentage. Five weighted components are computed from your capability
                    profile, so every recommendation traces back to evidence.
                  </p>
                  <p className="mt-3 font-mono text-xs text-secondary">
                    S = 0.40·T + 0.20·P + 0.20·E + 0.15·R + 0.05·C
                  </p>
                </div>
                <div className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
                  {[
                    ["T", "Technical coverage"],
                    ["P", "Skill proficiency"],
                    ["E", "Experience relevance"],
                    ["R", "Project relevance"],
                    ["C", "Transferable skills"],
                  ].map(([key, label]) => (
                    <div key={key} className="flex items-center justify-between border-t border-line pt-2">
                      <span className="text-secondary">{label}</span>
                      <span className="font-mono text-xs text-accent">{key}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="border-t border-line py-20 md:py-24">
          <div className="mx-auto max-w-[1280px] px-6 md:px-8">
            <div className="max-w-2xl">
              <h2 className="text-[28px] font-medium leading-[1.15] tracking-[-0.02em] text-foreground md:text-[36px]">
                Capability modeling without keyword matching
              </h2>
              <p className="mt-3 text-base leading-6 text-secondary">
                Traditional screeners count matching strings. CareerBoost tracks skill dependencies, evidence strength,
                and rubric-graded assessment scores.
              </p>
            </div>

            <div className="mt-12 grid gap-x-12 gap-y-8 md:grid-cols-2">
              {CAPABILITIES.map(({ title, body, Icon }, index) => (
                <div key={title} className="border-t border-line pt-5">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                      <Icon className="text-muted" />
                      <h3 className="text-base font-medium text-foreground">{title}</h3>
                    </div>
                    <span className="font-mono text-xs tabular text-muted">{index + 1}</span>
                  </div>
                  <p className="mt-2.5 text-sm leading-6 text-secondary">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="how" className="border-t border-line py-20 md:py-24">
          <div className="mx-auto max-w-[1280px] px-6 md:px-8">
            <div className="max-w-2xl">
              <h2 className="text-[28px] font-medium leading-[1.15] tracking-[-0.02em] text-foreground md:text-[36px]">
                Six steps from resume to reassessment
              </h2>
              <p className="mt-3 text-base leading-6 text-secondary">
                Every stage writes back to the same capability profile so scores reflect what you have proven
              </p>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {LOOP.map(([title, body], index) => (
                <div key={title} className="rounded-2xl border border-line bg-surface p-6">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono tabular text-accent">Step {index + 1}</span>
                    <span className="font-mono tabular text-muted">
                      {index < 5 ? `→ ${LOOP[index + 1][0]}` : "→ Match"}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-medium text-foreground">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-secondary">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="roles" className="border-t border-line py-20 md:py-24">
          <div className="mx-auto max-w-[1280px] px-6 md:px-8">
            <div className="max-w-2xl">
              <h2 className="text-[28px] font-medium leading-[1.15] tracking-[-0.02em] text-foreground md:text-[36px]">
                Eight benchmark roles in the graph
              </h2>
              <p className="mt-3 text-base leading-6 text-secondary">
                Role requirements are stored as weighted skill definitions with explicit mandatory gates
              </p>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {ROLES.map((role) => (
                <div key={role.id} className="rounded-xl border border-line bg-surface p-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-medium text-foreground">{role.title}</h3>
                    <span className="font-mono text-xs tabular text-muted">{role.skills.length} skills</span>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-secondary">
                    {role.skills
                      .slice(0, 4)
                      .map((skill) => skill.skill)
                      .join(" · ")}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-line py-20 md:py-24">
          <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-6 px-6 md:flex-row md:items-center md:px-8">
            <div className="max-w-xl">
              <h2 className="text-[28px] font-medium leading-[1.15] tracking-[-0.02em] text-foreground">
                Inspect your skill graph
              </h2>
              <p className="mt-2 text-base text-secondary">
                Paste a resume to generate your capability profile, role rankings, and targeted gap interview
              </p>
            </div>
            <Link
              href="/app"
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-foreground px-6 text-sm font-medium text-deep transition-[background-color,transform] duration-150 hover:bg-foreground/90 active:scale-[0.98]"
            >
              <span>Open workspace</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-deep py-8">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-2 px-6 text-xs text-muted sm:flex-row md:px-8">
          <span>CareerBoost · SkillGraph engine</span>
          <a
            href="https://github.com/dhanushonchain/CareerBoost"
            className="transition-colors duration-150 hover:text-foreground"
          >
            GitHub
          </a>
          <span>Runs locally in your browser</span>
        </div>
      </footer>
    </div>
  );
}
