"use client";

import { useState } from "react";
import type { Capability } from "@/lib/career-api";

export function SkillGraph({ capabilities }: { capabilities: Capability[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const visible = capabilities.slice(0, 12);
  const active = visible.find((capability) => capability.skill === selected) ?? visible[0];
  const center = { x: 260, y: 170 };
  return (
    <div className="skillgraph">
      <svg viewBox="0 0 520 340" role="img" aria-label="Interactive candidate capability graph">
        {visible.map((capability, index) => {
          const angle = (index / Math.max(visible.length, 1)) * Math.PI * 2 - Math.PI / 2;
          const x = center.x + Math.cos(angle) * 178;
          const y = center.y + Math.sin(angle) * 120;
          return (
            <g key={capability.skill}>
              <line
                x1={center.x} y1={center.y} x2={x} y2={y}
                stroke={capability.status === "inferred" ? "#6ea7b3" : "#9cb4d6"}
                strokeWidth="2" strokeDasharray={capability.status === "inferred" ? "5 5" : undefined}
              />
              <g
                role="button" tabIndex={0}
                aria-label={`Inspect ${capability.skill} evidence`}
                onClick={() => setSelected(capability.skill)}
                onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") setSelected(capability.skill); }}
                style={{ cursor: "pointer" }}
              >
                <circle cx={x} cy={y} r={selected === capability.skill ? 32 : 27}
                  fill={capability.status === "inferred" ? "#d8f4ef" : "#e5ecfa"}
                  stroke={capability.status === "inferred" ? "#18877e" : "#315fbd"} strokeWidth="2" />
                <text x={x} y={y + 4} textAnchor="middle" fontSize="10" fontWeight="700" fill="#1a3357">
                  {capability.skill.length > 11 ? capability.skill.slice(0, 10) + "…" : capability.skill}
                </text>
              </g>
            </g>
          );
        })}
        <circle cx={center.x} cy={center.y} r="48" fill="#1c3557" />
        <text x={center.x} y={center.y + 4} textAnchor="middle" fill="white" fontSize="13" fontWeight="700">Your profile</text>
      </svg>
      {active ? (
        <div className="graph-evidence">
          <strong>{active.skill}</strong>
          <span className="tag">{active.status}</span>
          <p>{active.evidence}</p>
          {active.reason && <small>{active.reason} · Confidence {Math.round(active.confidence * 100)}%</small>}
        </div>
      ) : (
        <p>No supported skills found yet. Add more project or experience detail to your resume.</p>
      )}
      {capabilities.length > visible.length && (
        <p className="muted">Showing {visible.length} of {capabilities.length} capabilities. All supported skills are included in role matching.</p>
      )}
    </div>
  );
}
