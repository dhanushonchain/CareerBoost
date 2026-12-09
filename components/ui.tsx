import type { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-line bg-surface p-6 ${className}`}>
      {children}
    </div>
  );
}

const TAG_TONES = {
  default: "border-line bg-raised/60 text-secondary",
  good: "border-positive/25 bg-positive/10 text-positive",
  warn: "border-caution/25 bg-caution/10 text-caution",
  bad: "border-negative/25 bg-negative/10 text-negative",
  info: "border-accent/25 bg-accent/10 text-accent",
  muted: "border-line bg-transparent text-muted",
} as const;

export type TagTone = keyof typeof TAG_TONES;

export function Tag({
  children,
  tone = "default",
  className = "",
}: {
  children: ReactNode;
  tone?: TagTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-normal leading-4 ${TAG_TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function StatusDot({ tone = "default" }: { tone?: TagTone }) {
  const color =
    tone === "good"
      ? "bg-positive"
      : tone === "warn"
        ? "bg-caution"
        : tone === "bad"
          ? "bg-negative"
          : tone === "info"
            ? "bg-accent"
            : "bg-muted";
  return <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${color}`} aria-hidden="true" />;
}

export function ScoreBar({
  label,
  value,
  highlight = false,
  hint,
}: {
  label: string;
  value: number;
  highlight?: boolean;
  hint?: string;
}) {
  const safe = Math.min(100, Math.max(0, value));
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs leading-4">
        <span className="text-secondary">{label}</span>
        <span className="font-mono tabular text-foreground">{Math.round(value)}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-sm bg-raised">
        <div
          className={`h-full rounded-sm transition-[width] duration-300 ease-out ${
            highlight ? "bg-accent" : "bg-secondary/65"
          }`}
          style={{ width: `${safe}%` }}
        />
      </div>
      {hint ? <p className="mt-1.5 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function ProficiencyDots({ value }: { value: number | null }) {
  const filled = value ?? 0;
  return (
    <span
      className="inline-flex items-center gap-1"
      title={`Proficiency ${value ?? "unknown"} of 5`}
      aria-label={`Proficiency ${value ?? 0} of 5`}
    >
      {[1, 2, 3, 4, 5].map((dot) => (
        <span
          key={dot}
          className={`h-1.5 w-3 rounded-[2px] ${dot <= filled ? "bg-accent" : "bg-raised"}`}
        />
      ))}
    </span>
  );
}
