import { AnimatePresence, motion } from "framer-motion";
import { formatValue } from "../../engine/format";
import type { QueueStructure } from "../../engine/types";
import type { VizProps } from "../registry";
import { StructLabel, transition } from "../shared";

/** Horizontal queue: items leave at the front (left) and join at the rear (right). */
export function QueueView({ structure: s, focus, speed }: VizProps<QueueStructure>) {
  const t = transition(speed);
  const n = s.items.length;
  return (
    <div className="queueviz" data-testid={`queue-${s.id}`} data-struct="queue">
      <StructLabel label={s.label} meta={`size ${n}`} />
      <div className={`queueviz__lane ${focus.has(`struct:${s.id}`) ? "is-focus" : ""}`}>
        <span className="queueviz__end">out ←</span>
        <div className="queueviz__items">
          <AnimatePresence initial={false} mode="popLayout">
            {s.items.map((it, i) => (
              <motion.div
                key={it.id}
                layout
                className={`queueviz__item cell--${s.tones[it.id] ?? "default"} ${focus.has(`item:${it.id}`) ? "is-focus" : ""}`}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={t}
                data-item={it.id}
              >
                {formatValue(it.value)}
                {i === 0 && <span className={`queueviz__tag ${focus.has(`${s.id}:front`) ? "is-focus" : ""}`}>front</span>}
                {i === n - 1 && <span className={`queueviz__tag queueviz__tag--rear ${focus.has(`${s.id}:rear`) ? "is-focus" : ""}`}>rear</span>}
              </motion.div>
            ))}
          </AnimatePresence>
          {n === 0 && <div className="struct__empty">empty</div>}
        </div>
        <span className="queueviz__end">← in</span>
      </div>
    </div>
  );
}
