import { useCallback, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useApp } from "../../state/store";
import { lineInfo, useCurrent } from "../hooks";
import { explainEvent, staticExplanation } from "../explain/explainEvent";
import { RichText } from "../explain/RichText";
import { CodeEditor } from "./CodeEditor";

/** Code editor plus the hover explanation tooltip. */
export function CodePanel({ touch = false }: { touch?: boolean }) {
  const { approach, source, range, lang, trace, cursor, input } = useCurrent();
  const hoverLine = useApp((s) => s.hoverLine);
  const setHoverLine = useApp((s) => s.setHoverLine);
  const runToLine = useApp((s) => s.runToLine);
  const [rect, setRect] = useState<DOMRect | null>(null);

  const executable = useMemo(() => new Set(Object.keys(source.stepsOn).map(Number)), [source]);

  const onHoverLine = useCallback(
    (l: number | null, r: DOMRect | null) => {
      if (touch) return;
      setHoverLine(l);
      setRect(r);
    },
    [setHoverLine, touch],
  );

  const tooltip = useMemo(() => {
    if (hoverLine === null || !trace || touch) return null;
    const info = lineInfo(approach, lang, hoverLine, trace.events, cursor);
    if (!info) return null;
    const ev = info.eventIndex === null ? null : trace.events[info.eventIndex];
    const ex = ev ? explainEvent(approach, ev, lang, input, trace.events) : staticExplanation(approach, info.stepIds, lang);
    const tag =
      info.relation === "current"
        ? "Running now"
        : info.relation === "next"
          ? `Runs next at step ${(info.eventIndex ?? 0) + 1}`
          : info.relation === "last"
            ? `Last ran at step ${(info.eventIndex ?? 0) + 1}`
            : "Doesn't run for this input";
    return { ex, tag, relation: info.relation };
  }, [hoverLine, trace, approach, lang, cursor, input, touch]);

  return (
    <div className="code-panel">
      <CodeEditor
        code={source.code}
        lang={lang}
        currentRange={range}
        hoverLine={touch ? null : hoverLine}
        executableLines={executable}
        onHoverLine={onHoverLine}
        onClickLine={runToLine}
      />
      {tooltip && rect &&
        createPortal(
          <div
            className="line-tooltip"
            role="tooltip"
            data-testid="line-tooltip"
            style={{
              left: Math.min(rect.left + 56, window.innerWidth - 380),
              top: rect.bottom + 6 + 220 > window.innerHeight ? undefined : rect.bottom + 6,
              bottom: rect.bottom + 6 + 220 > window.innerHeight ? window.innerHeight - rect.top + 6 : undefined,
            }}
          >
            <div className="line-tooltip__head">
              <strong>{tooltip.ex.label}</strong>
              <span className={`tag tag--${tooltip.relation}`}>{tooltip.tag}</span>
            </div>
            {tooltip.ex.what && <p className="line-tooltip__what"><RichText text={tooltip.ex.what} /></p>}
            <p className="line-tooltip__why"><span className="muted">Why: </span><RichText text={tooltip.ex.why} /></p>
            {tooltip.relation !== "never" && tooltip.relation !== "current" && <p className="line-tooltip__hint">Click to run to this line</p>}
          </div>,
          document.body,
        )}
    </div>
  );
}
