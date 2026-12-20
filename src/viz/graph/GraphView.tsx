import type { GraphStructure } from "../../engine/types";
import type { VizProps } from "../registry";
import { pointerColor, StructLabel, useWidth } from "../shared";

export function GraphView({ structure: s, focus, preview }: VizProps<GraphStructure>) {
  const [wrap, width] = useWidth<HTMLDivElement>();
  const w = Math.max(260, Math.min(560, width));
  const h = Math.round(w * 0.62);
  const r = 18;
  const pad = r + 14;
  const X = (x: number) => pad + x * (w - 2 * pad);
  const Y = (y: number) => pad + y * (h - 2 * pad);
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const ptrAt = new Map<string, string[]>();
  for (const p of s.pointers) if (p.target) ptrAt.set(p.target, [...(ptrAt.get(p.target) ?? []), p.name]);

  return (
    <div className="graphviz" ref={wrap} data-testid={`graph-${s.id}`} data-struct="graph">
      <StructLabel label={s.label} meta={`${s.nodes.length} vertices · ${s.edges.length} edges · ${s.directed ? "directed" : "undirected"}`} />
      <svg className={`graphviz__svg ${preview ? "is-preview" : ""}`} width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <defs>
          <marker id={`gah-${s.id}`} viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="currentColor" />
          </marker>
        </defs>
        {s.edges.map((e) => {
          const a = byId.get(e.from);
          const b = byId.get(e.to);
          if (!a || !b) return null;
          const key = `${e.from}->${e.to}`;
          const tone = s.edgeTones[key] ?? (s.directed ? undefined : s.edgeTones[`${e.to}->${e.from}`]) ?? "default";
          const x1 = X(a.x), y1 = Y(a.y), x2 = X(b.x), y2 = Y(b.y);
          const len = Math.hypot(x2 - x1, y2 - y1) || 1;
          const ux = (x2 - x1) / len, uy = (y2 - y1) / len;
          return (
            <line
              key={key}
              x1={x1 + ux * r}
              y1={y1 + uy * r}
              x2={x2 - ux * (r + (s.directed ? 3 : 0))}
              y2={y2 - uy * (r + (s.directed ? 3 : 0))}
              className={`graphviz__edge edge--${tone} ${focus.has(`edge:${key}`) || focus.has(`edge:${e.to}->${e.from}`) ? "is-focus" : ""}`}
              markerEnd={s.directed ? `url(#gah-${s.id})` : undefined}
              data-edge={key}
              data-tone={tone}
            />
          );
        })}
        {s.nodes.map((n) => {
          const tone = s.tones[n.id] ?? "default";
          const names = ptrAt.get(n.id);
          return (
            <g key={n.id} transform={`translate(${X(n.x)} ${Y(n.y)})`} data-node={n.id} data-tone={tone}>
              <circle r={r} className={`treeviz__node tone--${tone} ${focus.has(`node:${n.id}`) ? "is-focus" : ""}`} />
              <text className="treeviz__label" textAnchor="middle" dy="0.35em">
                {n.label}
              </text>
              {names && (
                <text className="treeviz__ptr" textAnchor="middle" y={-r - 7} style={{ fill: pointerColor(names[0] ?? "") }}>
                  {names.join(", ")}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
