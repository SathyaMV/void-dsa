import { AnimatePresence, motion } from "framer-motion";
import { useMemo } from "react";
import { formatValue } from "../../engine/format";
import { useApp } from "../../state/store";
import { StructureView } from "../../viz/registry";
import { lineInfo, useCurrent } from "../hooks";
import { RunErrorCard } from "../editor/RunErrorCard";

/** The visual simulation: structures, the current comparison, badges and live counters. */
export function VizPanel() {
  const { event, trace, approach, lang, cursor } = useCurrent();
  const hoverLine = useApp((s) => s.hoverLine);
  const speed = useApp((s) => s.speed);
  const blocked = useApp((s) => s.blocked);
  const running = useApp((s) => s.running);
  const runError = useApp((s) => s.runError);

  // Hovering a line previews which visual elements that line touches.
  const { focus, preview } = useMemo(() => {
    if (hoverLine !== null && trace) {
      const info = lineInfo(approach, lang, hoverLine, trace.events, cursor);
      const ev = info?.eventIndex != null ? trace.events[info.eventIndex] : null;
      if (ev) return { focus: new Set(ev.focus), preview: true };
    }
    return { focus: new Set(event?.focus ?? []), preview: false };
  }, [hoverLine, trace, approach, lang, cursor, event]);

  if (blocked) {
    return (
      <div className="viz viz--blocked">
        <p>{blocked}</p>
        <p className="muted">Change the input below to see the simulation.</p>
      </div>
    );
  }
  if (running && !trace) {
    return (
      <div className="viz viz--running" data-testid="viz-running">
        <span className="spinner" aria-hidden /> <span>Running your code…</span>
      </div>
    );
  }
  if (!event) {
    if (runError)
      return (
        <div className="viz viz--error" data-testid="viz-error">
          <RunErrorCard error={runError} compact />
          <p className="muted small">{runError.kind === "syntax" || runError.kind === "compile" ? "Fix the code and press Run again." : "Nothing ran, so there's nothing to show yet."}</p>
        </div>
      );
    return <div className="viz" />;
  }
  const atEnd = trace !== null && cursor === trace.events.length - 1;

  const compare = event.ops.find((o) => o.type === "compare");
  const check = event.ops.find((o) => o.type === "check");
  const ret = event.ops.find((o) => o.type === "return");

  return (
    <div className="viz" data-testid="viz">
      <div className="viz__badges">
        {event.viz.badges.map((b) => (
          <span key={b.label} className={`badge badge--${b.tone ?? "muted"} ${focus.has(`badge:${b.label}`) ? "is-focus" : ""}`}>
            <span className="badge__label">{b.label}</span>
            <span className="badge__value">{formatValue(b.value, lang)}</span>
          </span>
        ))}
        <div className="viz__stats">
          {event.viz.stats.map((s) => (
            <span key={s.label} className="stat">
              <span className="stat__value">{s.value}</span>
              <span className="stat__label">{s.label}</span>
            </span>
          ))}
        </div>
      </div>

      <div className={`viz__stage viz__stage--${event.viz.structures.length}`}>
        {event.viz.structures.map((s) => (
          <StructureView key={s.id} structure={s} focus={focus} preview={preview} speed={speed} />
        ))}
      </div>

      {runError && atEnd && (
        <div className="viz__error">
          <RunErrorCard error={runError} compact />
        </div>
      )}

      <div className="viz__op" aria-live="polite">
        <AnimatePresence mode="wait">
          {compare && compare.type === "compare" && (
            <motion.div key={`c${event.index}`} className={`op op--${compare.result ? "yes" : "no"}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
              <span className="op__side">
                {compare.leftLabel && <span className="op__label">{compare.leftLabel}</span>}
                <span className="op__val">{formatValue(compare.left, lang)}</span>
              </span>
              <span className="op__sym">{compare.op === "<=" ? "≤" : compare.op === ">=" ? "≥" : compare.op}</span>
              <span className="op__side">
                {compare.rightLabel && <span className="op__label">{compare.rightLabel}</span>}
                <span className="op__val">{formatValue(compare.right, lang)}</span>
              </span>
              <span className="op__result">{compare.result ? (lang === "python" ? "True" : "true") : lang === "python" ? "False" : "false"}</span>
            </motion.div>
          )}
          {!compare && check && check.type === "check" && (
            <motion.div key={`k${event.index}`} className={`op op--${check.result ? "yes" : "no"}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
              <span className="op__text">{check.text}</span>
              <span className="op__result">{check.result ? (lang === "python" ? "True" : "true") : lang === "python" ? "False" : "false"}</span>
            </motion.div>
          )}
          {ret && ret.type === "return" && (
            <motion.div key={`r${event.index}`} className={`op ${ret.value === -1 || ret.value === false ? "op--no" : "op--yes"}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
              <span className="op__label">return</span>
              <span className="op__val">{formatValue(ret.value, lang).slice(0, 80)}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
