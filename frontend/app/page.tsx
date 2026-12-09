"use client";

import { useRef, useState } from "react";
import { ArrowRight, FileText, Sparkles, UploadCloud } from "lucide-react";
import { HealthStatus } from "@/components/health-status";
import { SkillGraph } from "@/components/skill-graph";
import {
  analyzeResume, deleteSession, startInterview, submitAnswer,
  type Analysis, type Feedback, type Interview, type RoleMatch,
} from "@/lib/career-api";

const sample = `Education
B.Tech in Computer Science, Riverdale University, 2025
Projects
Built a React and TypeScript task dashboard with a FastAPI backend and PostgreSQL database.
Created a Python data analysis project using pandas and SQL to visualize customer trends.
Experience
Software engineering intern: developed REST API endpoints and used Git for team collaboration.
Certifications
AWS Cloud Practitioner
Skills
React, TypeScript, Python, FastAPI, PostgreSQL, SQL, Git, pandas, AWS`;

function sourceLabel(mode: string, task: string) {
  if (mode === "gemini") return `Gemini ${task}`;
  if (mode === "openai_compatible") return `OpenAI-compatible ${task}`;
  return `Local fallback ${task}`;
}

function SectionList({ title, items }: { title: string; items: { text: string }[] }) {
  return (
    <div className="profile-group">
      <h3>{title}</h3>
      {items.length ? <ul>{items.map((item, i) => <li key={i}>{item.text}</li>)}</ul> : <p>Not found in this resume.</p>}
    </div>
  );
}

export default function Home() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [roleId, setRoleId] = useState<string | null>(null);
  const [interview, setInterview] = useState<Interview | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const selectedRole: RoleMatch | undefined = analysis?.roles.find((role) => role.id === roleId) ?? analysis?.roles[0];
  const question = interview?.questions[questionIndex];

  async function handleAnalyze(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setError(""); setInterview(null); setFeedback(null);
    try {
      const result = await analyzeResume(text, file);
      setAnalysis(result);
      setRoleId(result.roles[0]?.id ?? null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Analysis failed");
    } finally { setBusy(false); }
  }

  async function handleInterview() {
    if (!analysis || !selectedRole) return;
    setBusy(true); setError(""); setFeedback(null);
    try {
      const result = await startInterview(analysis.session_id, selectedRole.id);
      setInterview(result); setQuestionIndex(0); setAnswer("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not start interview");
    } finally { setBusy(false); }
  }

  async function handleAnswer(event: React.FormEvent) {
    event.preventDefault();
    if (!analysis || !interview || !question) return;
    setBusy(true); setError("");
    try {
      const result = await submitAnswer(analysis.session_id, interview.interview_id, question.id, answer);
      setFeedback(result);
      setAnalysis({ ...analysis, profile: result.profile, roles: result.roles, roadmap: result.roadmap, roadmaps: result.roadmaps, roadmap_modes: result.roadmap_modes });
      if (result.next_question) {
        setInterview({
          ...interview,
          questions: interview.questions.map((item) =>
            item.id === result.next_question?.id ? result.next_question : item
          ),
        });
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not evaluate answer");
    } finally { setBusy(false); }
  }

  function nextQuestion() {
    setQuestionIndex((index) => index + 1); setAnswer(""); setFeedback(null);
  }

  async function clearSession() {
    if (analysis) {
      try { await deleteSession(analysis.session_id); }
      catch (cause) { setError(cause instanceof Error ? cause.message : "Could not clear session"); return; }
    }
    setAnalysis(null); setInterview(null); setFeedback(null); setText(""); setFile(null); setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <main className="app-shell">
      <header className="site-header">
        <a href="#top" className="brand" aria-label="CareerBoost home"><img src="/brand/careerboost-mark-green.svg" alt="" /><span>CareerBoost</span></a>
        <HealthStatus />
      </header>
      <section className="hero" id="top">
        <div>
          <p className="eyebrow">CAREER INTELLIGENCE · SKILLGRAPH</p>
          <h1>Discover what you&apos;re capable of.</h1>
          <p className="hero-copy">Upload a resume or paste its text. Explore supported capabilities, compare eight career paths, and practice the skills that matter next.</p>
        </div>
        <div className="hero-line"><span>01 · Resume</span><ArrowRight size={18} /><span>02 · Capability</span><ArrowRight size={18} /><span>03 · Career</span></div>
      </section>

      <section className="input-panel" aria-labelledby="input-title">
        <div className="section-head"><div><p className="step">Start here</p><h2 id="input-title">Add your resume</h2></div><FileText size={25} /></div>
        <form onSubmit={handleAnalyze}>
          <div className="input-grid">
            <label className="upload-box">
              <UploadCloud size={27} />
              <strong>{file ? file.name : "Upload a PDF"}</strong>
              <span>PDF only, up to 5 MB and 20 pages</span>
              <input ref={fileInputRef} type="file" accept=".pdf,application/pdf" onChange={(event) => { const selected = event.target.files?.[0] ?? null; if (selected && selected.size > 5 * 1024 * 1024) { setError("PDF exceeds the 5 MB limit"); event.target.value = ""; setFile(null); return; } setError(""); setFile(selected); if (selected) setText(""); }} />
            </label>
            <div className="text-entry">
              <label htmlFor="resume-text">Or paste resume text</label>
              <textarea id="resume-text" value={text} disabled={!!file} onChange={(event) => setText(event.target.value)} placeholder="Education, projects, experience, skills…" />
              <button className="text-button" type="button" onClick={() => { setFile(null); if (fileInputRef.current) fileInputRef.current.value = ""; setText(sample); }}>Use a sample resume</button>
            </div>
          </div>
          <div className="form-actions"><button className="primary-button" type="submit" disabled={busy || (!file && !text.trim())}>{busy ? "Analyzing…" : "Analyze resume"} <ArrowRight size={17} /></button><span>Temporary demo session · no account needed</span></div>
        </form>
      </section>

      {error && <div className="error" role="alert">{error}</div>}
      {analysis && <>
        <nav className="workspace-nav" aria-label="Analysis sections"><a href="#overview">Overview</a><a href="#matches">Career matches</a><a href="#skillgraph">SkillGraph</a><a href="#interview">Mock interview</a><a href="#roadmap">Learning roadmap</a></nav>
        <section className="results-intro" id="overview"><div><p className="step">YOUR CAREER PROFILE</p><h2>A profile built from evidence</h2></div><div className="results-actions"><span className="mode">{sourceLabel(analysis.profile.extraction_mode, "extraction")}</span><button className="text-button" onClick={clearSession}>Clear my data</button></div></section>
        <div className="results-grid">
          <section className="panel"><h2>Resume profile</h2><SectionList title="Education" items={analysis.profile.education} /><SectionList title="Projects" items={analysis.profile.projects} /><SectionList title="Experience" items={analysis.profile.experience} /><SectionList title="Certifications" items={analysis.profile.certifications} /></section>
          <section className="panel" id="skillgraph"><h2>SkillGraph</h2><p className="muted">Select a skill to inspect its supporting evidence. Dashed links indicate inferred capabilities.</p><SkillGraph capabilities={analysis.profile.capabilities} /></section>
        </div>

        <section className="role-section" id="matches"><div className="section-head"><div><p className="step">CAREER MATCHES</p><h2>Where your evidence aligns</h2></div><Sparkles size={25} /></div><p className="muted disclaimer">{analysis.notice}</p>
          <div className="role-grid">{analysis.roles.map((role) => <button className={`role-card ${selectedRole?.id === role.id ? "selected" : ""}`} type="button" key={role.id} onClick={() => { setRoleId(role.id); setInterview(null); setFeedback(null); }}><span>{role.name}</span><strong>{role.score}%</strong><small>{role.matched.length} supported · {role.unknown.length} need evidence</small></button>)}</div>
          {selectedRole && <div className="role-detail panel"><div className="role-detail-top"><div><p className="step">Selected path</p><h3>{selectedRole.name}</h3><p>{selectedRole.explanation}</p></div><strong className="big-score">{selectedRole.score}%</strong></div>
            <div className="gap-grid"><div><h4>Matched skills</h4><div className="chips">{selectedRole.matched.length ? selectedRole.matched.map((skill) => <span className="chip matched" key={skill}>{skill}</span>) : <span className="muted">No direct evidence yet</span>}</div></div><div><h4>Inferred or partial</h4><div className="chips">{selectedRole.inferred.length ? selectedRole.inferred.map((skill) => <span className="chip inferred" key={skill}>{skill}</span>) : <span className="muted">None identified</span>}</div></div><div><h4>Skills to verify ⓘ</h4><div className="chips">{selectedRole.unknown.length ? selectedRole.unknown.map((skill) => <span className={`chip ${selectedRole.critical_gaps.includes(skill) ? "critical" : "unknown"}`} key={skill}>{skill}</span>) : <span className="muted">All required skills identified.</span>}</div></div></div>
            <div className="score-breakdown">{Object.entries(selectedRole.breakdown).map(([name, value]) => <div key={name}><span>{name} · {Math.round(value.weight * 100)}%</span><strong>{value.score === null ? "Unavailable" : `${value.score}%`}</strong></div>)}</div>
            {!!selectedRole.evidence.length && <div className="match-evidence"><h4>Evidence behind this match</h4><ul>{selectedRole.evidence.map((item, i) => <li key={i}>{item}</li>)}</ul></div>}
            <button className="primary-button" onClick={handleInterview} disabled={busy}>Practice for this role <ArrowRight size={17} /></button>
          </div>}
        </section>

        {interview && <section className="panel interview" id="interview"><p className="step">InterviewIQ · {selectedRole?.name} · {sourceLabel(interview.generation_mode, "questions")}</p><h2>Question {Math.min(questionIndex + 1, 5)} of 5</h2>{question ? <><div className="question"><span className="chip inferred">{question.skill}</span><span className="muted">{question.difficulty}</span><h3>{question.question}</h3></div>{!feedback ? <form onSubmit={handleAnswer}><label htmlFor="answer">Your answer</label><textarea id="answer" value={answer} onChange={(event) => setAnswer(event.target.value)} minLength={3} required placeholder="Explain your reasoning and give a concrete example…" /><button className="primary-button" disabled={busy || answer.trim().length < 3}>{busy ? "Evaluating…" : "Submit answer"} <ArrowRight size={17} /></button></form> : <div className="feedback"><p className="step">SkillAssess feedback · {sourceLabel(feedback.evaluation_mode, "evaluation")}</p><div className="feedback-scores"><strong>{feedback.score}% assessment</strong><span>Technical {feedback.technical_correctness}%</span><span>Conceptual {feedback.conceptual_understanding}%</span></div><p>{feedback.feedback}</p><ul>{feedback.improvements.map((item, i) => <li key={i}>{item}</li>)}</ul><p className="muted">Capability evidence and role scores have been updated. One answer cannot verify practical competence.</p>{questionIndex < 4 && <button className="primary-button" onClick={nextQuestion}>Next question <ArrowRight size={17} /></button>}</div>}</> : <p>Interview complete. Review your updated role scores and roadmap below.</p>}</section>}

        <section className="panel roadmap" id="roadmap"><p className="step">CareerPath · {selectedRole?.name}</p><div className="roadmap-heading"><h2>What to learn next</h2><span className="mode">{sourceLabel(selectedRole ? analysis.roadmap_modes[selectedRole.id] : "local", "roadmap")}</span></div><div className="roadmap-grid">{(selectedRole ? analysis.roadmaps[selectedRole.id] : analysis.roadmap).map((item) => <article key={item.skill}><span className="mode">{item.priority}</span><h3>{item.skill}</h3><p>{item.action}</p><small>Milestone: {item.milestone}</small></article>)}</div></section>
      </>}
      <footer>CareerBoost · Discover your capabilities. Build your skills. Accelerate your career.</footer>
    </main>
  );
}
