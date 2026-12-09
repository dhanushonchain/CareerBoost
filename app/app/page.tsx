"use client";

import Link from "next/link";
import { useMemo, useState, type ComponentType, type SVGProps } from "react";
import {
  ArrowRightIcon,
  BrandMark,
  FileTextIcon,
  GitBranchIcon,
  LayersIcon,
  MessageSquareIcon,
  RotateCcwIcon,
  SlidersIcon,
  TargetIcon,
} from "@/components/Icons";
import { SkillGraph } from "@/components/SkillGraph";
import { Card, ProficiencyDots, ScoreBar, StatusDot, Tag, type TagTone } from "@/components/ui";
import { analyzeGaps, analyzeResume, matchRoles } from "@/lib/engine";
import { applyAssessment, evaluateAnswer, generateQuestions } from "@/lib/interview";
import { buildRoadmap } from "@/lib/roadmap";
import { ROLE_BY_ID } from "@/lib/roles";
import { usePersistentState } from "@/lib/store";
import type { Evaluation, Profile, Question } from "@/lib/types";

type Step = "resume" | "profile" | "matches" | "gaps" | "interview" | "roadmap";
type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

const STEPS: { id: Step; label: string; Icon: IconComponent }[] = [
  { id: "resume", label: "Resume", Icon: FileTextIcon },
  { id: "profile", label: "Profile", Icon: LayersIcon },
  { id: "matches", label: "Matches", Icon: TargetIcon },
  { id: "gaps", label: "Gaps", Icon: SlidersIcon },
  { id: "interview", label: "Interview", Icon: MessageSquareIcon },
  { id: "roadmap", label: "Roadmap", Icon: GitBranchIcon },
];

const STATUS_META: Record<string, { label: string; tone: TagTone }> = {
  explicit: { label: "Explicit", tone: "default" },
  resume_supported: { label: "Resume-supported", tone: "info" },
  inferred: { label: "Inferred", tone: "muted" },
  assessed: { label: "Assessed", tone: "good" },
  weak: { label: "Weak", tone: "bad" },
  unknown: { label: "Unknown", tone: "muted" },
};

const GAP_META: Record<string, { label: string; tone: TagTone }> = {
  matched: { label: "Matched", tone: "good" },
  weak: { label: "Weak", tone: "warn" },
  missing: { label: "Missing", tone: "bad" },
};

const SAMPLE_RESUME = `Premananda Sahu
Full-stack developer with 2 years of experience building web applications.

Experience
- Worked at Acme Corp as a software engineer, building internal dashboards with React, TypeScript and Node.js.
- Developed REST APIs with FastAPI and PostgreSQL for a customer analytics service.

Projects
- Built an e-commerce application using Django, PostgreSQL and React.
- Created a resume analyzer with Python and pandas that processes documents with PyMuPDF.

Skills
Python, SQL, Git, Docker`;

const primaryButton =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-foreground px-4 text-sm font-medium text-deep transition-[background-color,transform,opacity] duration-150 hover:bg-foreground/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40";

const secondaryButton =
  "inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-line-strong bg-raised px-3.5 text-xs font-medium text-foreground shadow-[inset_0_1px_0_rgba(218,241,222,0.1)] transition-[background-color,border-color,transform] duration-150 hover:bg-raised/80 active:scale-[0.98]";

export default function BoostApp() {
  const [profile, setProfile] = usePersistentState<Profile | null>("careerboost.profile", null);
  const [evaluations, setEvaluations] = usePersistentState<Evaluation[]>("careerboost.evaluations", []);
  const [resumeText, setResumeText] = usePersistentState<string>("careerboost.resume", "");
  const [step, setStep] = useState<Step>("resume");
  const [roleId, setRoleId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [upload, setUpload] = useState<{ status: "idle" | "reading" | "error"; message?: string }>({
    status: "idle",
  });
  const [dragging, setDragging] = useState(false);

  const matches = useMemo(() => (profile ? matchRoles(profile) : []), [profile]);
  const activeMatch = matches.find((match) => match.roleId === roleId) ?? matches[0];
  const activeRole = activeMatch ? ROLE_BY_ID.get(activeMatch.roleId) : undefined;
  const gaps = useMemo(
    () => (profile && activeRole ? analyzeGaps(profile, activeRole) : []),
    [profile, activeRole],
  );
  const roadmap = useMemo(
    () => (activeMatch ? buildRoadmap(activeMatch.roleId, gaps) : []),
    [activeMatch, gaps],
  );

  const readiness = matches[0]?.score ?? 0;
  const assessedCount = profile?.capabilities.filter((cap) => cap.status === "assessed").length ?? 0;

  const applyResume = (text: string, nextStep: Step) => {
    setProfile(analyzeResume(text));
    setEvaluations([]);
    setQuestions([]);
    setAnswers({});
    setRoleId(null);
    setStep(nextStep);
  };

  const handleAnalyze = () => {
    if (resumeText.trim().length < 40) return;
    applyResume(resumeText, "profile");
  };

  const uploadPdf = async (file: File) => {
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setUpload({ status: "error", message: "Only PDF files are supported." });
      return;
    }
    setUpload({ status: "reading" });
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/resume", { method: "POST", body });
      const data = (await response.json()) as { text?: string; pages?: number; error?: string };
      if (!response.ok || !data.text) throw new Error(data.error ?? "Could not read that PDF.");
      setResumeText(data.text);
      applyResume(data.text, "matches");
      setUpload({ status: "idle" });
    } catch (error) {
      setUpload({
        status: "error",
        message: error instanceof Error ? error.message : "Upload failed.",
      });
    }
  };

  const openRole = (id: string) => {
    setRoleId(id);
    setStep("gaps");
  };

  const startInterview = () => {
    if (!activeMatch) return;
    setQuestions(generateQuestions(activeMatch.roleId, gaps));
    setAnswers({});
    setStep("interview");
  };

  const submitAnswer = (question: Question) => {
    const answer = answers[question.id] ?? "";
    if (answer.trim().length < 10) return;
    const evaluation = evaluateAnswer(question, answer);
    setEvaluations((prev) => [...prev.filter((item) => item.skill !== question.skill), evaluation]);
    setProfile((prev) => (prev ? applyAssessment(prev, evaluation) : prev));
  };

  const resetAll = () => {
    setProfile(null);
    setEvaluations([]);
    setQuestions([]);
    setAnswers({});
    setRoleId(null);
    setResumeText("");
    setStep("resume");
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-deep">
        <div className="flex h-full items-center px-4 md:w-60 md:shrink-0 md:border-r md:border-line">
          <Link href="/" className="flex items-center gap-2.5 text-base font-medium tracking-[-0.01em] text-foreground">
            <BrandMark className="text-foreground" />
            <span>CareerBoost</span>
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-end gap-4 px-4 md:px-8">
          <div className="flex items-center gap-4 text-xs text-muted">
            <span>
              Top readiness <strong className="ml-1 font-mono font-medium tabular text-foreground">{readiness.toFixed(1)}%</strong>
            </span>
            <span className="hidden sm:inline">
              Capabilities <strong className="ml-1 font-mono font-medium tabular text-foreground">{profile?.capabilities.length ?? 0}</strong>
            </span>
            <span className="hidden sm:inline">
              Assessed <strong className="ml-1 font-mono font-medium tabular text-foreground">{assessedCount}</strong>
            </span>
          </div>
          {profile ? (
            <button onClick={resetAll} className={secondaryButton}>
              <RotateCcwIcon />
              <span>Reset</span>
            </button>
          ) : null}
        </div>
      </header>

      <div className="flex flex-1 flex-col md:flex-row">
        <aside className="border-b border-line bg-deep p-4 md:w-60 md:shrink-0 md:border-b-0 md:border-r">
          <p className="mb-2 hidden px-2.5 text-xs text-muted md:block">Workflow</p>
          <nav className="flex gap-1 overflow-x-auto md:flex-col">
            {STEPS.map(({ id, label, Icon }, index) => {
              const disabled = !profile && id !== "resume";
              const active = step === id;
              return (
                <button
                  key={id}
                  disabled={disabled}
                  onClick={() => setStep(id)}
                  className={`flex h-9 shrink-0 items-center gap-2.5 rounded-lg border px-2.5 text-left text-sm transition-[background-color,border-color,color] duration-150 ${
                    active
                      ? "border-line-strong bg-raised text-foreground shadow-[inset_0_1px_0_rgba(218,241,222,0.1)]"
                      : "border-transparent text-secondary hover:bg-raised/50 hover:text-foreground"
                  } disabled:cursor-not-allowed disabled:opacity-35`}
                >
                  <Icon className={active ? "text-accent" : "text-muted"} />
                  <span className="flex-1">{label}</span>
                  <span className="hidden font-mono text-xs tabular text-muted md:inline">{index + 1}</span>
                </button>
              );
            })}
          </nav>

          {profile && activeRole && activeMatch ? (
            <div className="mt-6 hidden border-t border-line pt-4 md:block">
              <p className="px-2.5 text-xs text-muted">Selected role</p>
              <div className="mt-2 rounded-lg border border-line bg-surface p-3">
                <p className="text-sm font-medium text-foreground">{activeRole.title}</p>
                <div className="mt-2 flex items-baseline justify-between text-xs">
                  <span className="text-muted">Compatibility</span>
                  <span className="font-mono tabular text-accent">{activeMatch.score.toFixed(1)}%</span>
                </div>
              </div>
            </div>
          ) : null}
        </aside>

        <main className="min-w-0 flex-1 p-6 md:p-8">
          <div className="max-w-[1200px] space-y-6">
            {step === "resume" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.02em] text-foreground">
                      Resume input
                    </h1>
                    <p className="mt-2 text-sm text-secondary">
                      Upload a PDF or paste plain resume text. Extraction runs locally on this machine, then SkillGraph ranks roles from it.
                    </p>
                  </div>
                  <button onClick={() => setResumeText(SAMPLE_RESUME)} className={secondaryButton}>
                    Load sample resume
                  </button>
                </div>

                <Card>
                  <div
                    onDragOver={(event) => {
                      event.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(event) => {
                      event.preventDefault();
                      setDragging(false);
                      const file = event.dataTransfer.files?.[0];
                      if (file) void uploadPdf(file);
                    }}
                    className={`mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed px-4 py-3 text-xs transition-colors duration-150 ${
                      dragging ? "border-accent bg-accent/10 text-foreground" : "border-line-strong text-muted"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <FileTextIcon className="shrink-0 text-accent" />
                      {upload.status === "reading" ? (
                        <span>Extracting text from your PDF…</span>
                      ) : (
                        <span>
                          Drop a PDF here, or{" "}
                          <label className="cursor-pointer font-medium text-foreground underline underline-offset-2">
                            browse
                            <input
                              type="file"
                              accept="application/pdf,.pdf"
                              className="hidden"
                              onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (file) void uploadPdf(file);
                                event.target.value = "";
                              }}
                            />
                          </label>
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-muted">Max 10 MB · text-based PDFs</span>
                  </div>
                  {upload.status === "error" ? (
                    <p className="mb-3 text-xs text-negative">{upload.message}</p>
                  ) : null}
                  <label htmlFor="resume-input" className="block text-xs text-muted">
                    Plain text resume
                  </label>
                  <textarea
                    id="resume-input"
                    value={resumeText}
                    onChange={(event) => setResumeText(event.target.value)}
                    rows={14}
                    placeholder="Paste your experience, projects, and skills"
                    className="mt-2 w-full rounded-xl border border-line bg-deep p-4 font-mono text-sm leading-6 text-foreground outline-none transition-colors duration-150 placeholder:text-muted focus:border-accent"
                  />
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                    <p className="text-xs text-muted">
                      SkillGraph separates explicit claims, resume-supported evidence, and one-hop inferred capabilities.
                    </p>
                    <button onClick={handleAnalyze} disabled={resumeText.trim().length < 40} className={primaryButton}>
                      <span>Analyse resume</span>
                      <ArrowRightIcon />
                    </button>
                  </div>
                </Card>
              </div>
            )}

            {step === "profile" && profile && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.02em] text-foreground">
                      Capability profile
                    </h1>
                    <p className="mt-2 text-sm text-secondary">
                      <span className="font-mono tabular text-foreground">{profile.capabilities.length}</span> capabilities extracted and linked from your resume
                    </p>
                  </div>
                  <button onClick={() => setStep("matches")} className={primaryButton}>
                    <span>See role matches</span>
                    <ArrowRightIcon />
                  </button>
                </div>

                <div className="grid items-start gap-6 lg:grid-cols-[1fr_440px]">
                  <Card>
                    <div className="flex items-center justify-between gap-2 border-b border-line pb-4">
                      <h2 className="text-base font-medium text-foreground">Extracted and inferred skills</h2>
                      <span className="font-mono text-xs tabular text-muted">
                        {profile.capabilities.length} total
                      </span>
                    </div>
                    <div className="mt-4 grid max-h-[544px] gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
                      {profile.capabilities.map((cap) => {
                        const meta = STATUS_META[cap.status] ?? STATUS_META.unknown;
                        return (
                          <div key={cap.skill} className="rounded-lg border border-line bg-deep p-4">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-medium text-foreground">{cap.skill}</span>
                              <span className="inline-flex items-center gap-1.5 text-xs text-secondary">
                                <StatusDot tone={meta.tone} />
                                {meta.label}
                              </span>
                            </div>
                            <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted">
                              <ProficiencyDots value={cap.proficiency} />
                              <span className="font-mono tabular">
                                {cap.confidence != null ? `${Math.round(cap.confidence * 100)}% conf` : "—"}
                              </span>
                            </div>
                            <p className="mt-2.5 line-clamp-2 text-xs leading-5 text-muted">{cap.evidence[0]}</p>
                          </div>
                        );
                      })}
                    </div>
                  </Card>

                  <Card>
                    <div className="border-b border-line pb-4">
                      <h2 className="text-base font-medium text-foreground">SkillGraph</h2>
                      <p className="mt-1 text-xs text-muted">
                        Inner ring holds evidenced skills; outer ring shows dashed inferred links.
                      </p>
                    </div>
                    <div className="mt-4">
                      <SkillGraph capabilities={profile.capabilities} />
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {step === "matches" && matches.length > 0 && profile && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.02em] text-foreground">
                    Role compatibility
                  </h1>
                  <p className="mt-2 text-sm text-secondary">
                    Weighted scores across technical coverage, proficiency, experience, projects, and transferable capabilities
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-line bg-surface p-5">
                    <p className="text-xs text-muted">Top matched role</p>
                    <p className="mt-2 font-mono text-[28px] font-medium leading-none tabular text-foreground">
                      {matches[0].score.toFixed(1)}%
                    </p>
                    <p className="mt-2 text-xs text-secondary">{matches[0].title}</p>
                  </div>
                  <div className="rounded-2xl border border-line bg-surface p-5">
                    <p className="text-xs text-muted">Capabilities mapped</p>
                    <p className="mt-2 font-mono text-[28px] font-medium leading-none tabular text-foreground">
                      {profile.capabilities.length}
                    </p>
                    <p className="mt-2 text-xs text-secondary">Across explicit and inferred nodes</p>
                  </div>
                  <div className="rounded-2xl border border-line bg-surface p-5">
                    <p className="text-xs text-muted">Assessed in interview</p>
                    <p className="mt-2 font-mono text-[28px] font-medium leading-none tabular text-foreground">
                      {assessedCount}
                    </p>
                    <p className="mt-2 text-xs text-secondary">Rubric-verified capabilities</p>
                  </div>
                </div>

                <div className="space-y-4">
                  {matches.map((match, index) => (
                    <Card key={match.roleId}>
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="max-w-2xl">
                          <div className="flex items-center gap-2.5">
                            <h2 className="text-lg font-medium text-foreground">{match.title}</h2>
                            {index === 0 ? <Tag tone="info">Top match</Tag> : null}
                          </div>
                          <p className="mt-1.5 text-sm leading-6 text-secondary">{match.explanation}</p>
                        </div>
                        <div className="text-right">
                          <div className="font-mono text-[28px] font-medium leading-none tabular text-foreground">
                            {match.score.toFixed(1)}%
                          </div>
                          <div className="mt-1.5 text-xs text-muted">Compatibility</div>
                        </div>
                      </div>

                      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                        <ScoreBar label="Technical" value={match.components.technical} highlight={index === 0} />
                        <ScoreBar label="Proficiency" value={match.components.proficiency} />
                        <ScoreBar label="Experience" value={match.components.experience} />
                        <ScoreBar label="Projects" value={match.components.projects} />
                        <ScoreBar label="Transferable" value={match.components.transferable} />
                      </div>

                      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                        {match.matched.slice(0, 6).map((skill) => (
                          <Tag key={skill} tone="default">
                            {skill}
                          </Tag>
                        ))}
                        {match.mandatoryMissing.map((skill) => (
                          <Tag key={skill} tone="bad">
                            Missing: {skill}
                          </Tag>
                        ))}
                        <button
                          onClick={() => openRole(match.roleId)}
                          className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-accent transition-colors duration-150 hover:text-accent/80"
                        >
                          <span>Inspect gaps</span>
                          <ArrowRightIcon />
                        </button>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {step === "gaps" && profile && activeMatch && activeRole && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.02em] text-foreground">
                      {activeRole.title} gaps
                    </h1>
                    <p className="mt-2 text-sm text-secondary">
                      <span className="font-mono tabular text-foreground">{activeMatch.score.toFixed(1)}%</span> compatibility ·{" "}
                      <span className="font-mono tabular text-foreground">{activeMatch.mandatoryMissing.length}</span> mandatory skills missing
                    </p>
                  </div>
                  <button onClick={startInterview} className={primaryButton}>
                    <span>Start interview</span>
                    <ArrowRightIcon />
                  </button>
                </div>

                <div className="overflow-hidden rounded-2xl border border-line bg-surface">
                  <div className="hidden grid-cols-[120px_180px_80px_1fr] gap-4 border-b border-line bg-deep px-6 py-3 text-xs text-muted sm:grid">
                    <span>State</span>
                    <span>Skill</span>
                    <span>Weight</span>
                    <span>Assessment note</span>
                  </div>
                  <div className="divide-y divide-line">
                    {gaps.map((gap) => {
                      const meta = GAP_META[gap.state] ?? GAP_META.missing;
                      return (
                        <div
                          key={gap.skill}
                          className="grid items-center gap-2 px-6 py-4 sm:grid-cols-[120px_180px_80px_1fr] sm:gap-4"
                        >
                          <div className="flex items-center gap-2 text-xs text-secondary">
                            <StatusDot tone={meta.tone} />
                            <span>{meta.label}</span>
                          </div>
                          <div className="text-sm font-medium text-foreground">{gap.skill}</div>
                          <div className="font-mono text-xs tabular text-muted">w·{gap.weight}</div>
                          <div className="text-xs leading-5 text-secondary">{gap.note}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {step === "interview" && activeMatch && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.02em] text-foreground">
                      Adaptive interview
                    </h1>
                    <p className="mt-2 text-sm text-secondary">
                      Targeted prompts for {activeRole?.title} gaps, graded against a four-point rubric
                    </p>
                  </div>
                  {activeRole ? <Tag tone="default">{activeRole.title}</Tag> : null}
                </div>

                {questions.length === 0 ? (
                  <Card>
                    <p className="text-sm text-secondary">
                      Questions focus on your weak and missing skills for {activeRole?.title ?? "the selected role"}.
                    </p>
                    <button onClick={startInterview} className={`${primaryButton} mt-4`}>
                      <span>Generate questions</span>
                      <ArrowRightIcon />
                    </button>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {questions.map((question) => {
                      const result = evaluations.find((item) => item.skill === question.skill);
                      return (
                        <Card key={question.id}>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <Tag tone="info">{question.type}</Tag>
                            <h2 className="text-base font-medium text-foreground">{question.skill}</h2>
                          </div>
                          <p className="mt-3 text-sm leading-6 text-foreground">{question.prompt}</p>
                          <ul className="mt-3 grid gap-x-6 gap-y-1 text-xs text-muted sm:grid-cols-2">
                            {question.rubric.map((item) => (
                              <li key={item}>· {item}</li>
                            ))}
                          </ul>
                          <textarea
                            value={answers[question.id] ?? ""}
                            onChange={(event) =>
                              setAnswers((prev) => ({ ...prev, [question.id]: event.target.value }))
                            }
                            rows={4}
                            placeholder="Write your technical answer"
                            className="mt-4 w-full rounded-lg border border-line bg-deep p-3.5 text-sm leading-6 text-foreground outline-none transition-colors duration-150 placeholder:text-muted focus:border-accent"
                          />
                          <div className="mt-3 flex items-center justify-between gap-4">
                            <span className="text-xs text-muted">Scored on correctness, depth, and clarity</span>
                            <button
                              onClick={() => submitAnswer(question)}
                              disabled={(answers[question.id] ?? "").trim().length < 10}
                              className={secondaryButton}
                            >
                              Submit answer
                            </button>
                          </div>

                          {result ? (
                            <div className="mt-4 rounded-lg border border-line bg-deep p-4">
                              <div className="flex items-baseline justify-between text-sm">
                                <span className="font-medium text-foreground">Assessment score</span>
                                <span className="font-mono text-base font-medium tabular text-foreground">
                                  {result.score}%
                                </span>
                              </div>
                              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                                {result.dimensions.map((dimension) => (
                                  <ScoreBar
                                    key={dimension.name}
                                    label={dimension.name}
                                    value={dimension.score}
                                    highlight={dimension.score >= 70}
                                  />
                                ))}
                              </div>
                              <p className="mt-3 text-xs leading-5 text-secondary">{result.feedback}</p>
                            </div>
                          ) : null}
                        </Card>
                      );
                    })}

                    <div className="flex flex-wrap justify-end gap-3">
                      <button onClick={() => setStep("matches")} className={secondaryButton}>
                        Reassess matches
                      </button>
                      <button onClick={() => setStep("roadmap")} className={primaryButton}>
                        <span>View roadmap</span>
                        <ArrowRightIcon />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {step === "roadmap" && activeMatch && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.02em] text-foreground">
                      Learning roadmap
                    </h1>
                    <p className="mt-2 text-sm text-secondary">
                      Ordered stages to close remaining gaps for {activeRole?.title}
                    </p>
                  </div>
                  {activeRole ? <Tag tone="default">{activeRole.title}</Tag> : null}
                </div>

                <Card>
                  <ol className="relative space-y-6 before:absolute before:bottom-3 before:left-3 before:top-3 before:w-px before:bg-line">
                    {roadmap.map((stage, index) => (
                      <li key={stage.title} className="relative pl-10">
                        <span className="absolute left-0 top-0 flex h-6 w-6 items-center justify-center rounded-full border border-line-strong bg-raised font-mono text-xs tabular text-secondary">
                          {index + 1}
                        </span>
                        <h2 className="text-sm font-medium text-foreground">{stage.title}</h2>
                        <p className="mt-1 text-sm leading-6 text-secondary">{stage.description}</p>
                        {stage.project ? (
                          <p className="mt-2.5 rounded-lg border border-line bg-deep px-3 py-2 text-xs leading-5 text-secondary">
                            <span className="font-medium text-foreground">Project: </span>
                            {stage.project}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                </Card>

                <div className="flex flex-wrap justify-end gap-3">
                  <button onClick={startInterview} className={secondaryButton}>
                    Interview again
                  </button>
                  <button onClick={() => setStep("matches")} className={primaryButton}>
                    <span>Reassess matches</span>
                    <ArrowRightIcon />
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
