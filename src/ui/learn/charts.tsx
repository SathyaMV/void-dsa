import { useMemo, useState } from "react";
import { seeded } from "../../algorithms/kit";
import type { AnyApproach, AnyProblem } from "../../algorithms/types";
import type { Trace } from "../../engine/types";

const COLORS = ["var(--accent)", "var(--amber)", "var(--ptr-right)", "var(--green)", "var(--ptr-left)", "var(--red)"];

export interface Series {
  label: string;
  points: { x: number; y: number }[];
  highlight?: boolean;
}

/** Small dependency-free SVG line chart. */
export function LineChart({ series, xLabel, yLabel, height = 220, yMax }: { series: Series[]; xLabel: string; yLabel: string; height?: number; yMax?: number }) {
  const W = 560, H = height, pad = { l: 46, r: 12, t: 12, b: 34 };
  const xs = series.flatMap((s) => s.points.map((p) => p.x));
  const ys = series.flatMap((s) => s.points.map((p) => p.y));
  const x0 = Math.min(...xs, 0), x1 = Math.max(...xs, 1);
  const y1 = yMax ?? Math.max(1, ...ys);
  const X = (x: number) => pad.l + ((x - x0) / Math.max(1e-9, x1 - x0)) * (W - pad.l - pad.r);
  const Y = (y: number) => H - pad.b - (Math.min(y, y1) / y1) * (H - pad.t - pad.b);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(f * y1));
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${yLabel} by ${xLabel}`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={Y(t)} y2={Y(t)} className="chart__grid" />
            <text x={pad.l - 6} y={Y(t)} className="chart__tick" textAnchor="end" dy="0.35em">
              {t >= 1000 ? `${Math.round(t / 100) / 10}k` : t}
            </text>
          </g>
        ))}
        {[...new Set(xs)].sort((a, b) => a - b).map((x) => (
          <text key={x} x={X(x)} y={H - pad.b + 14} className="chart__tick" textAnchor="middle">
            {x}
          </text>
        ))}
        <text x={(pad.l + W - pad.r) / 2} y={H - 4} className="chart__axis" textAnchor="middle">
          {xLabel}
        </text>
        <text x={12} y={(pad.t + H - pad.b) / 2} className="chart__axis" textAnchor="middle" transform={`rotate(-90 12 ${(pad.t + H - pad.b) / 2})`}>
          {yLabel}
        </text>
        {series.map((s, k) => (
          <g key={s.label} style={{ ["--c" as string]: COLORS[k % COLORS.length] }} className={s.highlight ? "chart__series is-hl" : "chart__series"}>
            <polyline points={s.points.map((p) => `${X(p.x)},${Y(p.y)}`).join(" ")} />
            {s.points.map((p) => (
              <circle key={p.x} cx={X(p.x)} cy={Y(p.y)} r={s.highlight ? 3.2 : 2.4}>
                <title>{`${s.label}: ${xLabel} ${p.x} → ${Math.round(p.y * 10) / 10}`}</title>
              </circle>
            ))}
          </g>
        ))}
      </svg>
      <div className="chart__legend">
        {series.map((s, k) => (
          <span key={s.label} className={`chart__key ${s.highlight ? "is-hl" : ""}`} style={{ ["--c" as string]: COLORS[k % COLORS.length] }}>
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export const metricOf = (a: AnyApproach, t: Trace) => (a.metric ? a.metric.of(t) : t.events.length);
export const metricLabel = (a: AnyApproach) => a.metric?.label ?? "steps executed";

/**
 * Operations vs input size, measured by actually running every approach on
 * reproducible random inputs. Nothing here is estimated.
 */
export function OpsChart({ problem, current }: { problem: AnyProblem; current: string }) {
  const data = useMemo(() => {
    const [lo, hi] = problem.input.sizeRange;
    const count = Math.min(8, hi - lo + 1);
    const sizes = [...new Set(Array.from({ length: count }, (_, k) => Math.round(lo + ((hi - lo) * k) / Math.max(1, count - 1))))];
    return problem.approaches.map((a) => ({
      label: a.label,
      highlight: a.id === current,
      points: sizes.flatMap((size) => {
        const rand = seeded(1000 + size);
        const ys: number[] = [];
        for (let s = 0; s < 3; s++) {
          const input = problem.input.random(size, rand);
          if (a.precondition?.(input)) continue;
          try {
            ys.push(metricOf(a, a.run(input)));
          } catch {
            /* step limit */
          }
        }
        return ys.length ? [{ x: size, y: ys.reduce((p, c) => p + c, 0) / ys.length }] : [];
      }),
    }));
  }, [problem, current]);
  const labels = [...new Set(problem.approaches.map(metricLabel))];
  return (
    <LineChart
      series={data}
      xLabel={problem.input.sizeLabel ?? "input size"}
      yLabel={labels.length === 1 ? (labels[0] as string) : "operations (each approach's own count)"}
    />
  );
}

const CURVES: { label: string; f: (n: number) => number }[] = [
  { label: "O(1)", f: () => 1 },
  { label: "O(log n)", f: (n) => Math.log2(Math.max(1, n)) },
  { label: "O(n)", f: (n) => n },
  { label: "O(n log n)", f: (n) => n * Math.log2(Math.max(1, n)) },
  { label: "O(n²)", f: (n) => n * n },
  { label: "O(2ⁿ)", f: (n) => 2 ** n },
];

/** Interactive comparison of growth rates for the Big O lessons. */
export function GrowthChart() {
  const [n, setN] = useState(16);
  const [cap, setCap] = useState(256);
  const xs = Array.from({ length: 9 }, (_, k) => Math.max(1, Math.round((n * (k + 1)) / 9)));
  const series = CURVES.map((c) => ({ label: c.label, points: xs.map((x) => ({ x, y: c.f(x) })) }));
  return (
    <div className="growth">
      <div className="growth__controls">
        <label>
          n up to <strong>{n}</strong>
          <input type="range" min={4} max={64} value={n} onChange={(e) => setN(Number(e.target.value))} />
        </label>
        <label>
          Clip the y-axis at <strong>{cap.toLocaleString()}</strong>
          <input type="range" min={4} max={12} value={Math.log2(cap)} onChange={(e) => setCap(2 ** Number(e.target.value))} />
        </label>
      </div>
      <LineChart series={series} xLabel="n" yLabel="operations" yMax={cap} />
      <table className="growth__table">
        <thead>
          <tr>
            <th>n = {n}</th>
            {CURVES.map((c) => (
              <th key={c.label}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>operations</td>
            {CURVES.map((c) => {
              const v = c.f(n);
              return <td key={c.label}>{v > 1e9 ? v.toExponential(1) : Math.round(v).toLocaleString()}</td>;
            })}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
