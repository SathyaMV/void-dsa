import { AnimatePresence, motion } from "framer-motion";
import { formatValue } from "../../engine/format";
import type { StackStructure } from "../../engine/types";
import type { VizProps } from "../registry";
import { StructLabel, transition } from "../shared";

/** Vertical stack, top at the top. Last in, first out. */
export function StackView({ structure: s, focus, speed }: VizProps<StackStructure>) {
  const t = transition(speed);
  const items = [...s.items].reverse();
  return (
    <div className="stackviz" data-testid={`stack-${s.id}`} data-struct="stack">
      <StructLabel label={s.label} meta={`size ${s.items.length}`} />
      <div className={`stackviz__well ${focus.has(`struct:${s.id}`) ? "is-focus" : ""}`}>
        <AnimatePresence initial={false}>
          {items.map((it, k) => (
            <motion.div
              key={it.id}
              layout
              className={`stackviz__item cell--${s.tones[it.id] ?? "default"} ${focus.has(`item:${it.id}`) ? "is-focus" : ""}`}
              initial={{ opacity: 0, y: -24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -24 }}
              transition={t}
              data-item={it.id}
            >
              <span>{typeof it.value === "string" ? it.value : formatValue(it.value)}</span>
              {k === 0 && <span className={`stackviz__top ${focus.has(`${s.id}:top`) ? "is-focus" : ""}`}>← top</span>}
            </motion.div>
          ))}
        </AnimatePresence>
        {s.items.length === 0 && <div className="struct__empty">empty</div>}
      </div>
    </div>
  );
}
