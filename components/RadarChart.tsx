import { QuestCategory } from "@/lib/types";

const AXES: { category: QuestCategory; label: string }[] = [
  { category: "travel", label: "Travel" },
  { category: "social", label: "Social" },
  { category: "creative", label: "Creative" },
  { category: "adventure", label: "Adventure" },
  { category: "wellness", label: "Wellness" },
  { category: "learning", label: "Learning" },
];

const CENTER = 100;
const OUTER_RADIUS = 80;

function pointOnAxis(index: number, radius: number): { x: number; y: number } {
  const angle = (Math.PI / 3) * index - Math.PI / 2;
  return { x: CENTER + radius * Math.cos(angle), y: CENTER + radius * Math.sin(angle) };
}

interface RadarChartProps {
  points: Record<QuestCategory, number>;
}

export default function RadarChart({ points }: RadarChartProps) {
  const maxValue = Math.max(50, ...AXES.map((a) => points[a.category]));

  const dataPolygon = AXES.map((axis, i) => {
    const radius = (points[axis.category] / maxValue) * OUTER_RADIUS;
    const { x, y } = pointOnAxis(i, radius);
    return `${x},${y}`;
  }).join(" ");

  return (
    <svg viewBox="0 0 200 200" className="h-56 w-56">
      {[0.25, 0.5, 0.75, 1].map((scale) => (
        <polygon
          key={scale}
          points={AXES.map((_, i) => {
            const { x, y } = pointOnAxis(i, OUTER_RADIUS * scale);
            return `${x},${y}`;
          }).join(" ")}
          fill="none"
          stroke="var(--border)"
          strokeWidth={1}
          opacity={0.3}
        />
      ))}
      {AXES.map((axis, i) => {
        const edge = pointOnAxis(i, OUTER_RADIUS);
        const label = pointOnAxis(i, OUTER_RADIUS + 14);
        return (
          <g key={axis.category}>
            <line x1={CENTER} y1={CENTER} x2={edge.x} y2={edge.y} stroke="var(--border)" strokeWidth={1} opacity={0.3} />
            <text
              x={label.x}
              y={label.y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-ink-muted text-[9px] font-semibold uppercase"
            >
              {axis.label}
            </text>
          </g>
        );
      })}
      <polygon points={dataPolygon} fill="var(--accent-wash)" stroke="var(--accent-500)" strokeWidth={2} />
    </svg>
  );
}
