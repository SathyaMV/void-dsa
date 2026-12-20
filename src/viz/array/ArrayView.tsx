import { motion } from "framer-motion";
import { formatValue } from "../../engine/format";
import type { ArrayStructure } from "../../engine/types";
import type { VizProps } from "../registry";
import { pointerColor, StructLabel, transition, useWidth } from "../shared";

/**
 * Array visualizer. Layout is computed from the container width so it works from
 * a phone in portrait to a wide monitor. Slot -1 and slot n are reserved so a
 * pointer that walks off either end (right = -1, left = n) is still visible.
 * Cells are keyed by stable ids, so a swap visibly moves the two elements.
 */
export function ArrayView({ structure: s, focus, preview, speed }: VizProps<ArrayStructure>) {
  const [wrap, width] = useWidth<HTMLDivElement>();
  const n = s.values.length;
  const bars = s.display === "bars";
  const slots = n + 2;
  const pitch = Math.max(22, Math.min(68, width / slots));
  const cell = pitch * 0.86;
  const x = (i: number) => (i + 1) * pitch + (pitch - cell) / 2;
  const totalW = slots * pitch;
  const t = transition(speed);
  const fontSize = Math.max(10, Math.min(18, cell * 0.36));

  const nums = s.values.map((x) => (typeof x === "number" ? x : 0));
  const maxAbs = Math.max(1, ...nums.map(Math.abs));
  const barMax = 120;
  const cellH = bars ? barMax : cell;

  // Stack pointer labels into rows so that no two labels overlap, even when the
  // cells are narrow (phones) and neighbouring indexes have long names.
  const labelHalf = (p: (typeof s.pointers)[number]) => {
    const text = p.name.length + (p.index < 0 || p.index >= n ? ` = ${p.index}`.length : 0);
    return (text * 7.4 + 12) / 2;
  };
  const pointerRows: number[] = new Array(s.pointers.length).fill(0);
  const rowEnds: number[] = [];
  s.pointers
    .map((p, k) => ({ p, k, cx: x(p.index) + cell / 2 }))
    .sort((a, b) => a.cx - b.cx || a.k - b.k)
    .forEach(({ p, k, cx }) => {
      const left = cx - labelHalf(p);
      let r = rowEnds.findIndex((end) => end + 4 <= left);
      if (r < 0) r = rowEnds.length;
      rowEnds[r] = cx + labelHalf(p);
      pointerRows[k] = r;
    });
  const maxRows = s.pointers.length ? Math.max(1, rowEnds.length) : 0;
  const isFocus = (id: string) => focus.has(id);
  const top = s.range ? 30 : 8;
  const indexH = 18;
  const pointerTop = top + cellH + indexH + (s.range ? 14 : 4);
  const height = pointerTop + maxRows * 26 + 6;

  return (
    <div className="arrayviz" ref={wrap} data-testid={`array-${s.id}`} data-struct="array">
      <StructLabel label={s.label} meta={`length ${n}`} />
      {n === 0 ? (
        <div className="struct__empty">{s.emptyText ?? "empty"}</div>
      ) : (
        <div className={`arrayviz__stage ${isFocus(`array:${s.id}`) || isFocus(`struct:${s.id}`) ? "is-focus" : ""} ${preview ? "is-preview" : ""}`} style={{ width: totalW, height }}>
          {s.range && (
            <motion.div
              className={`arrayviz__range ${isFocus(`range:${s.id}`) ? "is-focus" : ""}`}
              initial={false}
              animate={{ x: x(s.range[0]) - 3, width: Math.max(0, x(s.range[1]) - x(s.range[0])) + cell + 6 }}
              transition={t}
              style={{ top: top - 22, height: cellH + indexH + 30 }}
            >
              <span className="arrayviz__range-label">{s.rangeLabel}</span>
            </motion.div>
          )}

          {s.values.map((value, i) => {
            const tone = s.tones[i] ?? "default";
            const key = s.ids?.[i] ?? i;
            const h = bars ? Math.max(26, (Math.abs(nums[i] ?? 0) / maxAbs) * barMax) : cell;
            return (
              <motion.div
                key={key}
                className={`cell cell--${tone} ${bars ? "cell--bar" : ""} ${isFocus(`${s.id}[${i}]`) ? "is-focus" : ""}`}
                initial={false}
                animate={{ x: x(i), y: top + (cellH - h) }}
                transition={t}
                style={{ left: 0, top: 0, width: cell, height: h, fontSize }}
                data-index={i}
                data-tone={tone}
                aria-label={`${s.label}[${i}] = ${formatValue(value)}${tone !== "default" ? `, ${tone}` : ""}`}
              >
                {typeof value === "string" ? value : formatValue(value)}
              </motion.div>
            );
          })}

          {s.values.map((_, i) => (
            <div key={`i${i}`} className="cell-index" style={{ left: x(i), top: top + cellH + 2, width: cell }}>
              {s.indexLabels?.[i] ?? i}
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
      )}
    </div>
  );
}
