"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRightIcon } from "@/components/Icons";
import { Tag } from "@/components/ui";
import { analyzeResume, matchRoles } from "@/lib/engine";

const SAMPLES = [
  {
    label: "Developer",
    text: `Full-stack developer with 2 years of experience.
Experience
- Built internal dashboards with React, TypeScript and Node.js.
- Developed REST APIs with FastAPI and PostgreSQL.
Projects
- E-commerce app using Django, PostgreSQL and React.
Skills: Python, SQL, Git, Docker`,
  },
  {
    label: "Data analyst",
    text: `Data analyst with 1 year of experience.
Experience
- Built Excel dashboards and SQL reports for the marketing team.
Projects
- Analysed sales data with Python and pandas, then visualised trends.
Skills: SQL, Excel, Statistics, Python, Data Visualization`,
  },
  {
    label: "DevOps",
    text: `DevOps engineer focused on containers and automation.
Experience
- Managed Linux servers and CI/CD pipelines at a startup.
- Deployed services with Docker and AWS.
Projects
- Kubernetes migration for a small microservices stack.
Skills: Linux, Docker, CI/CD, Networking, Git`,
  },
];

export function LandingDemo() {
  const [active, setActive] = useState(0);
  const [text, setText] = useState(SAMPLES[0].text);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  // The engine stamps wall-clock IDs, which Next 16 forbids during prerender, so compute after mount.
  const analysis = useMemo(() => {
    if (!mounted) return null;
    const profile = analyzeResume(text);
    return { capabilities: profile.capabilities, matches: matchRoles(profile) };
  }, [mounted, text]);

  const capabilities = analysis?.capabilities ?? [];
  const matches = analysis?.matches ?? [];

  const top = matches[0];
  const inferred = capabilities.filter((cap) => cap.status === "inferred").length;

  return (
    <div className="rounded-2xl border border-line bg-surface p-6">
      <div className="flex items-start justify-between gap-4 border-b border-line pb-5">
        <div>
          <p className="text-xs text-muted">Live preview · runs in your browser</p>
          <p className="mt-1 text-lg font-medium text-foreground">{top ? top.title : "Waiting for text"}</p>
        </div>
        <div className="text-right">
          <p className="font-mono text-[28px] font-medium leading-none tabular text-foreground">
            {top ? top.score.toFixed(1) : "0.0"}%
          </p>
          <p className="mt-1 text-xs text-muted">Top match</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {SAMPLES.map((sample, index) => (
          <button
            key={sample.label}
            onClick={() => {
              setActive(index);
              setText(sample.text);
            }}
            className={`rounded-md border px-2 py-1 text-xs transition-colors duration-150 ${
              active === index
                ? "border-line-strong bg-raised text-foreground"
                : "border-line text-muted hover:text-foreground"
            }`}
          >
            {sample.label}
          </button>
        ))}
      </div>

      <textarea
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setActive(-1);
        }}
        rows={5}
        aria-label="Editable sample resume"
        className="mt-3 w-full resize-none rounded-lg border border-line bg-deep p-3 font-mono text-xs leading-5 text-foreground outline-none transition-colors duration-150 focus:border-accent"
      />

      <div className="mt-4 space-y-2.5">
        {matches.slice(0, 3).map((match) => (
          <div key={match.roleId} className="flex items-center gap-3 text-xs">
            <span className="w-32 shrink-0 truncate text-secondary">{match.title}</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-sm bg-raised">
              <div className="h-full rounded-sm bg-accent" style={{ width: `${match.score}%` }} />
            </div>
            <span className="w-12 shrink-0 text-right font-mono tabular text-foreground">
              {match.score.toFixed(1)}%
            </span>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5 border-t border-line pt-4">
        {capabilities.slice(0, 8).map((cap) => (
          <Tag key={cap.skill} tone={cap.status === "inferred" ? "muted" : "default"}>
            {cap.skill}
          </Tag>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4 text-xs text-muted">
        <span>
          <span className="font-mono tabular text-foreground">{capabilities.length}</span> capabilities ·{" "}
          <span className="font-mono tabular text-foreground">{inferred}</span> inferred
        </span>
        <Link href="/app" className="inline-flex items-center gap-1 text-foreground transition-opacity hover:opacity-80">
          Open workspace <ArrowRightIcon width={12} height={12} />
        </Link>
      </div>
    </div>
  );
}
