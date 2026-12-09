import type { Capability } from "@/lib/types";

const STATUS_COLOR: Record<string, string> = {
  assessed: "#6cd4a0",
  resume_supported: "#8eb69b",
  explicit: "#daf1de",
  inferred: "#8eb69b",
  weak: "#e36d6d",
  unknown: "#8eb69b",
};

const LEGEND: { key: string; label: string }[] = [
  { key: "assessed", label: "Assessed" },
  { key: "resume_supported", label: "Resume-supported" },
  { key: "explicit", label: "Explicit" },
  { key: "inferred", label: "Inferred" },
  { key: "weak", label: "Weak" },
];

/** Deterministic two-tier radial layout: evidenced skills inside, inferred capabilities outside. */
export function SkillGraph({ capabilities }: { capabilities: Capability[] }) {
  const nodes = capabilities.slice(0, 18);
  const size = 440;
  const center = size / 2;

  const core = nodes.filter((cap) => cap.status !== "inferred");
  const inferred = nodes.filter((cap) => cap.status === "inferred");

  const positions = new Map<string, { x: number; y: number }>();

  const placeRing = (items: Capability[], radius: number, offsetAngle: number) => {
    items.forEach((cap, index) => {
      const angle = (index / Math.max(1, items.length)) * Math.PI * 2 - Math.PI / 2 + offsetAngle;
      positions.set(cap.skill, {
        x: center + radius * Math.cos(angle),
        y: center + radius * Math.sin(angle),
      });
    });
  };

  if (inferred.length === 0) {
    placeRing(core, 148, 0);
  } else if (core.length === 0) {
    placeRing(inferred, 148, 0);
  } else {
    placeRing(core, 88, 0);
    placeRing(inferred, 168, Math.PI / Math.max(4, inferred.length));
  }

  const edges = nodes.flatMap((node) =>
    (node.inferredFrom ?? [])
      .filter((from) => positions.has(from))
      .map((from) => ({ from, to: node.skill, key: `${from}->${node.skill}` })),
  );

  return (
    <div>
      <svg viewBox={`0 0 ${size} ${size}`} className="h-auto w-full" role="img" aria-label="Candidate SkillGraph">
        <circle cx={center} cy={center} r={88} fill="none" stroke="rgba(218,241,222,0.08)" strokeWidth={1} />
        {inferred.length > 0 && core.length > 0 ? (
          <circle cx={center} cy={center} r={168} fill="none" stroke="rgba(218,241,222,0.08)" strokeWidth={1} />
        ) : null}

        {edges.map((edge) => {
          const from = positions.get(edge.from)!;
          const to = positions.get(edge.to)!;
          return (
            <line
              key={edge.key}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke="rgba(142,182,155,0.35)"
              strokeWidth={1}
              strokeDasharray="3 4"
            />
          );
        })}

        {nodes.map((cap) => {
          const position = positions.get(cap.skill)!;
          const color = STATUS_COLOR[cap.status] ?? STATUS_COLOR.unknown;
          const isInferred = cap.status === "inferred";
          return (
            <g key={cap.skill}>
              <circle
                cx={position.x}
                cy={position.y}
                r={isInferred ? 7 : 8}
                fill="var(--surface)"
                stroke={color}
                strokeWidth={1.5}
                strokeDasharray={isInferred ? "2 2" : undefined}
              />
              <circle cx={position.x} cy={position.y} r={2.5} fill={color} />
              <text
                x={position.x}
                y={position.y + 20}
                textAnchor="middle"
                fontSize={12}
                fontFamily="var(--font-sans)"
                fill="#b6d3be"
              >
                {cap.skill.length > 16 ? `${cap.skill.slice(0, 15)}…` : cap.skill}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-3">
        {LEGEND.map((item) => (
          <div key={item.key} className="flex items-center gap-1.5 text-xs text-muted">
            <span
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor: item.key === "inferred" ? "transparent" : STATUS_COLOR[item.key],
                border: item.key === "inferred" ? `1.5px dashed ${STATUS_COLOR[item.key]}` : undefined,
              }}
              aria-hidden="true"
            />
            <span>{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
