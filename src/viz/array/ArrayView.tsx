import { motion } from "framer-motion";
import { useLayoutEffect, useRef, useState } from "react";
import { animSeconds } from "../../engine/player";
import { formatValue } from "../../engine/format";
import type { ArrayStructure } from "../../engine/types";
import type { VizProps } from "../registry";

const POINTER_COLORS: Record<string, string> = {
  left: "var(--ptr-left)",
  right: "var(--ptr-right)",
  mid: "var(--ptr-mid)",
  i: "var(--ptr-left)",
  j: "var(--ptr-right)",
};
const pointerColor = (name: string) => POINTER_COLORS[name] ?? "var(--accent)";

/**
 * Array visualizer. Layout is computed from the container width so it works from
 * a phone in portrait to a wide monitor. Slot -1 and slot n are reserved so a
 * pointer that walks off either end (right = -1, left = n) is still visible.
 */
export function ArrayView({ structure: s, focus, preview, speed }: VizProps<ArrayStructure>) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => entry && setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = s.values.length;
  const slots = n + 2;
  const pitch = Math.max(22, Math.min(68, width / slots));
  const cell = pitch * 0.86;
  const x = (i: number) => (i + 1) * pitch + (pitch - cell) / 2;
  const totalW = slots * pitch;
  const t = { duration: animSeconds(speed), ease: [0.3, 0.7, 0.2, 1] as const };
  const fontSize = Math.max(11, Math.min(18, cell * 0.36));

  // Stack pointers that share an index.
  const rows = new Map<number, number>();
  const pointerRows = s.pointers.map((p) => {
    const r = rows.get(p.index) ?? 0;
    rows.set(p.index, r + 1);
    return r;
  });
  const maxRows = Math.max(1, ...rows.values());

  const isFocus = (id: string) => focus.has(id);
  const top = 30; // room for the range bracket
  const cellsH = cell;
  const indexH = 18;
  const pointerTop = top + cellsH + indexH + 14;
  const height = pointerTop + maxRows * 26 + 6;

  return (
    <div className="arrayviz" ref={wrap} data-testid="array-viz">
      <div className="arrayviz__label">
        <span className="arrayviz__name">{s.label}</span>
        <span className="muted small">length {n}</span>
      </div>
      <div className={`arrayviz__stage ${isFocus(`array:${s.id}`) ? "is-focus" : ""} ${preview ? "is-preview" : ""}`} style={{ width: totalW, height }}>
        {s.range && (
          <motion.div
            className={`arrayviz__range ${isFocus(`range:${s.id}`) ? "is-focus" : ""}`}
            initial={false}
            animate={{ x: x(s.range[0]) - 3, width: x(s.range[1]) - x(s.range[0]) + cell + 6 }}
            transition={t}
            style={{ top: top - 22, height: cellsH + indexH + 30 }}
          >
            <span className="arrayviz__range-label">{s.rangeLabel}</span>
          </motion.div>
        )}

        {s.values.map((v, i) => {
          const tone = s.tones[i] ?? "default";
          return (
            <div
              key={i}
              className={`cell cell--${tone} ${isFocus(`${s.id}[${i}]`) ? "is-focus" : ""}`}
              style={{ left: x(i), top, width: cell, height: cell, fontSize }}
              data-index={i}
              data-tone={tone}
              aria-label={`${s.label}[${i}] = ${formatValue(v)}${tone !== "default" ? `, ${tone}` : ""}`}
            >
              {formatValue(v)}
            </div>
          );
        })}

        {s.values.map((_, i) => (
          <div key={`i${i}`} className="cell-index" style={{ left: x(i), top: top + cellsH + 2, width: cell }}>
            {i}
          </div>
        ))}

        {s.pointers.map((p, k) => (
          <motion.div
            key={p.name}
            className={`pointer ${isFocus(`pointer:${p.name}`) ? "is-focus" : ""}`}
            initial={false}
            animate={{ x: x(p.index) + cell / 2, y: pointerTop + (pointerRows[k] ?? 0) * 26 }}
            transition={t}
            style={{ ["--ptr" as string]: pointerColor(p.name) }}
            data-pointer={p.name}
            data-index={p.index}
          >
            <span className="pointer__arrow">▲</span>
            <span className="pointer__name">
              {p.name}
              {p.index < 0 || p.index >= n ? <span className="pointer__oob"> = {p.index}</span> : null}
            </span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
