import { motion } from "framer-motion";
import { formatValue } from "../../engine/format";
import type { LinkedListStructure } from "../../engine/types";
import type { VizProps } from "../registry";
import { pointerColor, StructLabel, transition, useWidth } from "../shared";

/**
 * Nodes are laid out left to right by `order`; arrows are drawn from each node's
 * `next` field, so a reversed pointer visibly points backwards. A pointer to
 * null sits on the "null" slot after the last node.
 */
export function LinkedListView({ structure: s, focus, preview, speed }: VizProps<LinkedListStructure>) {
  const [wrap, width] = useWidth<HTMLDivElement>();
  const slots = s.order.length + 1;
  const pitch = Math.max(64, Math.min(118, width / Math.max(slots, 1)));
  const boxW = pitch * 0.62;
  const boxH = 40;
  const top = 26;
  const xOf = (id: string | null) => {
    const i = id === null ? s.order.length : s.order.indexOf(id);
    return (i < 0 ? s.order.length : i) * pitch + 8;
  };
  const t = transition(speed);
  const byId = new Map(s.nodes.map((n) => [n.id, n]));

  const rows = new Map<string, number>();
  const pRows = s.pointers.map((p) => {
    const k = p.target ?? "null";
    const r = rows.get(k) ?? 0;
    rows.set(k, r + 1);
    return r;
  });
  const maxRows = s.pointers.length ? Math.max(1, ...rows.values()) : 0;
  const pointerTop = top + boxH + 34;
  const height = pointerTop + maxRows * 24 + 8;
  const totalW = slots * pitch + 16;

  return (
    <div className="llviz" ref={wrap} data-testid={`list-${s.id}`} data-struct="linkedList">
      <StructLabel label={s.label} meta={`${s.order.length} node${s.order.length === 1 ? "" : "s"}`} />
      <div className={`llviz__stage ${preview ? "is-preview" : ""}`} style={{ width: totalW, height }}>
        <svg className="llviz__arrows" width={totalW} height={height}>
          <defs>
            <marker id={`ah-${s.id}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="currentColor" />
            </marker>
          </defs>
          {s.nodes.map((n) => {
            if (!s.order.includes(n.id)) return null;
            const x1 = xOf(n.id) + boxW;
            const y = top + boxH / 2;
            const tone = s.edgeTones?.[n.id] ?? "default";
            const isLast = s.order[s.order.length - 1] === n.id;
            if (n.next === null && !isLast) {
              // A null pointer in the middle of the drawing: a short stub ending in ∅, never a long line that looks like a link.
              return (
                <g key={n.id} className={`llviz__edge edge--${tone} ${focus.has(`edge:${n.id}`) ? "is-focus" : ""}`}>
                  <path d={`M ${x1 - 10} ${y} L ${x1 + 6} ${y}`} fill="none" />
                  <text x={x1 + 9} y={y + 4} className="llviz__nullmark">∅</text>
                </g>
              );
            }
            const targetX = xOf(n.next);
            let d: string;
            if (n.next !== null && targetX < x1) {
              // Backwards arrow: loop under the nodes.
              const x2 = targetX + boxW / 2;
              d = `M ${x1 - 6} ${y + boxH / 2} C ${x1 - 6} ${y + boxH + 14}, ${x2} ${y + boxH + 14}, ${x2} ${y + boxH / 2 + 2}`;
            } else {
              d = `M ${x1 - 10} ${y} L ${n.next === null ? targetX + 4 : targetX - 2} ${y}`;
            }
            return (
              <motion.path
                key={n.id}
                d={d}
                initial={false}
                animate={{ d }}
                transition={t}
                className={`llviz__edge edge--${tone} ${focus.has(`edge:${n.id}`) ? "is-focus" : ""}`}
                markerEnd={`url(#ah-${s.id})`}
                fill="none"
              />
            );
          })}
        </svg>
        <div className="llviz__null" style={{ left: xOf(null) + 6, top: top + boxH / 2 - 11 }}>null</div>
        {s.order.map((id) => {
          const n = byId.get(id);
          if (!n) return null;
          const tone = s.tones[id] ?? "default";
          return (
            <motion.div
              key={id}
              className={`llnode cell--${tone} ${focus.has(`node:${id}`) ? "is-focus" : ""}`}
              initial={{ opacity: 0, y: top - 16 }}
              animate={{ opacity: 1, x: xOf(id), y: top }}
              transition={t}
              style={{ width: boxW, height: boxH }}
              data-node={id}
              data-value={String(n.value)}
            >
              <span className="llnode__val">{formatValue(n.value)}</span>
              <span className="llnode__next" />
            </motion.div>
          );
        })}
        {s.pointers.map((p, k) => (
          <motion.div
            key={p.name}
            className={`pointer ${focus.has(`pointer:${p.name}`) ? "is-focus" : ""}`}
            initial={false}
            animate={{ x: xOf(p.target) + (p.target === null ? 18 : boxW / 2), y: pointerTop + (pRows[k] ?? 0) * 24 }}
            transition={t}
            style={{ ["--ptr" as string]: pointerColor(p.name) }}
            data-pointer={p.name}
            data-target={p.target ?? "null"}
          >
            <span className="pointer__arrow">▲</span>
            <span className="pointer__name">{p.name}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
