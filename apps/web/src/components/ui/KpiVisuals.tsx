"use client";
import type { CSSProperties } from "react";

export function ScoreCurve({
  values,
  light = false,
  id,
}: {
  values: number[];
  light?: boolean;
  id: string;
}) {
  const gradId = `kpi-grad-${id}`;
  const cls = "kpi-curve" + (light ? " kpi-curve-light" : "");

  if (values.length === 0) {
    return (
      <div className="kpi-viz" aria-hidden="true">
        <svg className={cls} viewBox="0 0 180 34">
          <line x1="2" y1="26" x2="178" y2="26" className="kpi-curve-base" />
        </svg>
      </div>
    );
  }

  if (values.length === 1) {
    const clamped = Math.max(0, Math.min(100, values[0]));
    const y = Number((28 - (clamped / 100) * 20).toFixed(1));
    return (
      <div className="kpi-viz" aria-hidden="true">
        <svg className={cls} viewBox="0 0 180 34">
          <line x1="2" y1="29" x2="178" y2="29" className="kpi-curve-base" />
          <line x1="4" y1={y} x2="174" y2={y} className="kpi-curve-line" />
          <circle cx="174" cy={y} r="3.2" className="kpi-curve-dot" />
        </svg>
      </div>
    );
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const floor = Math.max(0, min - 10);
  const ceil = Math.min(100, Math.max(max + 6, floor + 18));
  const span = Math.max(ceil - floor, 1);

  const pts = values.map((v, i) => {
    const x = 4 + (i / (values.length - 1)) * 170;
    const ratio = Math.max(0, Math.min(1, (v - floor) / span));
    const y = 28 - ratio * 21;
    return { x, y };
  });

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const dx = (p1.x - p0.x) * 0.42;
    d += ` C ${(p0.x + dx).toFixed(1)} ${p0.y.toFixed(1)}, ${(p1.x - dx).toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }

  const last = pts[pts.length - 1];
  const area = `${d} L ${last.x.toFixed(1)} 32 L ${pts[0].x.toFixed(1)} 32 Z`;
  const stopColor = light ? "#ffc16b" : "var(--navy)";

  return (
    <div className="kpi-viz" aria-hidden="true">
      <svg className={cls} viewBox="0 0 180 34" preserveAspectRatio="none">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stopColor} stopOpacity={light ? "0.3" : "0.16"} />
            <stop offset="100%" stopColor={stopColor} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#${gradId})`} />
        <path d={d} className="kpi-curve-line" vectorEffect="non-scaling-stroke" />
        <circle cx={last.x.toFixed(1)} cy={last.y.toFixed(1)} r="3" className="kpi-curve-dot" />
      </svg>
    </div>
  );
}

export function StepMeter({
  done,
  total,
  columns = 10,
}: {
  done: number;
  total: number;
  columns?: number;
}) {
  let filled = total > 0 ? Math.round((done / total) * columns) : 0;
  if (done > 0 && filled === 0) filled = 1;
  if (done < total && filled === columns) filled = columns - 1;

  return (
    <div className="kpi-viz" aria-hidden="true">
      <div
        className="kpi-steps"
        style={{ "--step-cols": columns } as CSSProperties}
      >
        {Array.from({ length: columns }, (_, i) => (
          <i key={i} className={i < filled ? "filled" : undefined} />
        ))}
      </div>
    </div>
  );
}

export function ProportionBar({
  total,
  parts,
}: {
  total: number;
  parts: { value: number; tone: "navy" | "sage" | "amber" | "muted" }[];
}) {
  const safeTotal = Math.max(total, 1);
  return (
    <div className="kpi-viz" aria-hidden="true">
      <div className="kpi-prop">
        <div className="kpi-prop-track">
          {total > 0 &&
            parts
              .filter((p) => p.value > 0)
              .map((p, idx) => (
                <i
                  key={idx}
                  className={`kpi-prop-seg tone-${p.tone}`}
                  style={{ width: `${(p.value / safeTotal) * 100}%` }}
                />
              ))}
        </div>
      </div>
    </div>
  );
}
