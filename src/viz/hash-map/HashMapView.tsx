import { AnimatePresence, motion } from "framer-motion";
import { formatValue } from "../../engine/format";
import type { HashMapStructure } from "../../engine/types";
import type { VizProps } from "../registry";
import { StructLabel, transition } from "../shared";

/** Hash map as its internal buckets (with collision chains), or as a plain key → value table. */
export function HashMapView({ structure: s, focus, speed }: VizProps<HashMapStructure>) {
  const t = transition(speed);
  const tone = (k: unknown) => s.tones[String(k)] ?? "default";
  const keyFocus = (k: unknown) => focus.has(`key:${s.id}:${String(k)}`);

  if (s.mode === "table") {
    const entries = s.entries ?? [];
    return (
      <div className="mapviz" data-testid={`map-${s.id}`} data-struct="hashMap">
        <StructLabel label={s.label} meta={`${entries.length} ${s.keysOnly ? "item" : "entr"}${entries.length === 1 ? (s.keysOnly ? "" : "y") : s.keysOnly ? "s" : "ies"}`} />
        {s.note && <div className="mapviz__note">{s.note}</div>}
        <div className={`mapviz__table ${s.keysOnly ? "is-set" : ""} ${focus.has(`struct:${s.id}`) ? "is-focus" : ""}`}>
          <AnimatePresence initial={false}>
            {entries.map((e) => (
              <motion.div
                key={String(e.key)}
                layout
                className={`mapviz__row cell--${tone(e.key)} ${keyFocus(e.key) ? "is-focus" : ""}`}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={t}
                data-key={String(e.key)}
              >
                <span className="mapviz__key">{typeof e.key === "string" ? e.key : formatValue(e.key)}</span>
                {!s.keysOnly && (
                  <>
                    <span className="mapviz__arrow">→</span>
                    <span className="mapviz__val">{formatValue(e.value)}</span>
                  </>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
          {entries.length === 0 && <div className="struct__empty">empty</div>}
        </div>
      </div>
    );
  }

  const buckets = s.buckets ?? [];
  return (
    <div className="mapviz" data-testid={`map-${s.id}`} data-struct="hashMap">
      <StructLabel label={s.label} meta={`${buckets.length} buckets`} />
      {s.note && <div className="mapviz__note">{s.note}</div>}
      <div className="mapviz__buckets">
        {buckets.map((chain, b) => (
          <div key={b} className={`bucket ${s.activeBucket === b ? "is-active" : ""} ${focus.has(`bucket:${s.id}:${b}`) ? "is-focus" : ""}`} data-bucket={b}>
            <span className="bucket__idx">{b}</span>
            <div className="bucket__chain">
              <AnimatePresence initial={false}>
                {chain.map((e, k) => (
                  <motion.span key={String(e.key)} layout className="bucket__link" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={t}>
                    {k > 0 && <span className="bucket__arrow">→</span>}
                    <span className={`bucket__entry cell--${tone(e.key)} ${keyFocus(e.key) ? "is-focus" : ""}`} data-key={String(e.key)}>
                      {typeof e.key === "string" ? e.key : formatValue(e.key)}: {formatValue(e.value)}
                    </span>
                  </motion.span>
                ))}
              </AnimatePresence>
              {chain.length === 0 && <span className="bucket__empty">empty</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
