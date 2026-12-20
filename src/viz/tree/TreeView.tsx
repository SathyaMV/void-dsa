import { motion } from "framer-motion";
import type { TreeStructure } from "../../engine/types";
import type { VizProps } from "../registry";
import { pointerColor, StructLabel, transition, useWidth } from "../shared";
import { layoutTree } from "./layout";

export function TreeView({ structure: s, focus, preview, speed }: VizProps<TreeStructure>) {
  const [wrap, width] = useWidth<HTMLDivElement>();
  const { pos, width: slots, depth } = layoutTree(s);
  const longest = Math.max(1, ...s.nodes.map((n) => n.label.length));
  const labelW = longest * 7.6 + 14;
  const pitch = Math.max(36, labelW + 8, Math.min(76, (width - 20) / slots));
  const r = Math.min(19, Math.max(14, pitch * 0.42));
  const nodeW = Math.max(2 * r, labelW);
  const levelH = 66;
  const padTop = 30;
  const X = (x: number) => 10 + x * pitch + pitch / 2;
  const Y = (d: number) => padTop + d * levelH + r;
  const totalW = Math.max(slots * pitch + 20, 120);
  const height = padTop + (depth + 1) * levelH + 10;
  const t = transition(speed);
  const byId = new Map(s.nodes.map((n) => [n.id, n]));

  const pointersAt = new Map<string, string[]>();
  for (const p of s.pointers) if (p.target) pointersAt.set(p.target, [...(pointersAt.get(p.target) ?? []), p.name]);

  return (
    <div className="treeviz" ref={wrap} data-testid={`tree-${s.id}`} data-struct="tree">
      <StructLabel label={s.label} meta={`${pos.size} node${pos.size === 1 ? "" : "s"}`} />
      {s.root === null ? (
        <div className="struct__empty">{s.emptyText ?? "empty tree"}</div>
      ) : (
        <svg className={`treeviz__svg ${preview ? "is-preview" : ""}`} width={totalW} height={height} viewBox={`0 0 ${totalW} ${height}`}>
          {s.nodes.map((n) =>
            n.children.map((c) => {
              if (!c || !pos.has(c) || !pos.has(n.id)) return null;
              const a = pos.get(n.id)!;
              const b = pos.get(c)!;
              const child = byId.get(c);
              return (
                <g key={`${n.id}-${c}`}>
                  <motion.line
                    initial={false}
                    animate={{ x1: X(a.x), y1: Y(a.depth), x2: X(b.x), y2: Y(b.depth) }}
                    transition={t}
                    className={`treeviz__edge edge--${s.tones[c] === "visited" || s.tones[c] === "found" ? "active" : "default"} ${focus.has(`edge:${c}`) ? "is-focus" : ""}`}
                  />
                  {child?.edge && (
                    <motion.text initial={false} animate={{ x: (X(a.x) + X(b.x)) / 2 - 8, y: (Y(a.depth) + Y(b.depth)) / 2 }} transition={t} className="treeviz__edgelabel">
                      {child.edge}
                    </motion.text>
                  )}
                </g>
              );
            }),
          )}
          {s.nodes.map((n) => {
            const p = pos.get(n.id);
            if (!p) return null;
            const tone = s.tones[n.id] ?? "default";
            const names = pointersAt.get(n.id);
            return (
              <motion.g key={n.id} initial={{ opacity: 0 }} animate={{ opacity: 1, x: X(p.x), y: Y(p.depth) }} transition={t} data-node={n.id} data-label={n.label} data-tone={tone}>
                <rect x={-nodeW / 2} y={-r} width={nodeW} height={2 * r} rx={r} className={`treeviz__node tone--${tone} ${focus.has(`node:${n.id}`) ? "is-focus" : ""}`} />
                <text className="treeviz__label" textAnchor="middle" dy="0.35em" style={{ fontSize: longest > 3 ? 12 : Math.max(10, Math.min(14, r * 0.75)) }}>
                  {n.label}
                </text>
                {n.sub && (
                  <text className="treeviz__sub" textAnchor="middle" y={r + 13}>
                    {n.sub}
                  </text>
                )}
                {names && (
                  <text className={`treeviz__ptr ${names.some((nm) => focus.has(`pointer:${nm}`)) ? "is-focus" : ""}`} textAnchor="middle" y={-r - 7} style={{ fill: pointerColor(names[0] ?? "") }}>
                    {names.join(", ")}
                  </text>
                )}
              </motion.g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
