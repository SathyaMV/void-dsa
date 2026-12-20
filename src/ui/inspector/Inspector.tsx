import { useEffect, useRef } from "react";
import { formatValue, isReferenceKind, typeLabel } from "../../engine/format";
import type { LanguageId, TraceEvent } from "../../engine/types";
import { type InspectorTab, useApp } from "../../state/store";
import { languageChanges } from "../explain/changes";
import { useCurrent } from "../hooks";

const TABS: { id: InspectorTab; label: string }[] = [
  { id: "variables", label: "Variables" },
  { id: "stack", label: "Call stack" },
  { id: "history", label: "History" },
];

export function Inspector({ embedded = false }: { embedded?: boolean }) {
  const tab = useApp((s) => s.inspectorTab);
  const open = useApp((s) => s.inspectorOpen);
  const setUi = useApp((s) => s.setUi);
  const isOpen = embedded || open;

  return (
    <section className={`inspector ${isOpen ? "is-open" : ""}`} aria-label="Execution state">
      <div className="inspector__tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            className={`tab ${tab === t.id ? "is-on" : ""}`}
            onClick={() => setUi({ inspectorTab: t.id, inspectorOpen: true })}
          >
            {t.label}
          </button>
        ))}
        {!embedded && (
          <button className="inspector__toggle" onClick={() => setUi({ inspectorOpen: !open })} aria-expanded={open}>
            {open ? "Hide" : "Show"}
          </button>
        )}
      </div>
      {isOpen && (
        <div className="inspector__body">
          {tab === "variables" && <Variables />}
          {tab === "stack" && <CallStack />}
          {tab === "history" && <History />}
        </div>
      )}
    </section>
  );
}

function Variables() {
  const { event, lang, trace } = useCurrent();
  if (!event || !trace) return <p className="empty">No execution yet.</p>;
  const changed = new Map(languageChanges(event, trace.events[event.index - 1], lang).map((c) => [c.name, c]));
  const names = Object.keys(event.vars);
  return (
    <table className="vars" data-testid="variables">
      <thead>
        <tr>
          <th>Name</th>
          <th>Type</th>
          <th>Value</th>
        </tr>
      </thead>
      <tbody>
        {names.map((name) => {
          const v = event.vars[name]!;
          const c = changed.get(name);
          const outOfScope = v.blockEnded && lang !== "python";
          return (
            <tr key={`${name}-${event.index}`} className={`${c ? "is-changed" : ""} ${outOfScope ? "is-out" : ""}`}>
              <td className="vars__name">{name}</td>
              <td className="vars__type">{typeLabel(v.kind, lang)}</td>
              <td className="vars__value">
                {c && c.from !== undefined && (
                  <>
                    <span className="vars__from">{formatValue(c.from, lang)}</span>
                    <span className="vars__arrow">→</span>
                  </>
                )}
                <span className="vars__to">{formatValue(v.value, lang)}</span>
                {c && c.from === undefined && <span className="chip chip--new">new</span>}
                {isReferenceKind(v.kind) && (
                  <span className="chip" title="Arrays live on the heap. The variable holds a reference to the same array the caller passed in, so nothing is copied.">
                    reference
                  </span>
                )}
                {v.blockEnded && <ScopeChip lang={lang} name={name} />}
              </td>
            </tr>
          );
        })}
        {[...changed.values()]
          .filter((c) => c.to === undefined)
          .map((c) => (
            <tr key={`gone-${c.name}`} className="is-out">
              <td className="vars__name">{c.name}</td>
              <td />
              <td className="vars__value">
                <span className="vars__from">{formatValue(c.from, lang)}</span> <span className="chip">gone</span>
              </td>
            </tr>
          ))}
      </tbody>
    </table>
  );
}

function ScopeChip({ lang, name }: { lang: LanguageId; name: string }) {
  return lang === "python" ? (
    <span className="chip" title={`In Python, variables belong to the whole function, so ${name} still exists after the loop body ends.`}>still in scope</span>
  ) : (
    <span className="chip chip--muted" title={`In ${lang === "java" ? "Java" : "JavaScript"}, ${name} is declared inside the loop body, so it disappears when the body ends. It is created again on the next pass.`}>
      out of scope
    </span>
  );
}

function CallStack() {
  const { event, lang } = useCurrent();
  if (!event) return <p className="empty">No execution yet.</p>;
  const frames = [...event.callStack].reverse();
  return (
    <div className="stack" data-testid="call-stack">
      <p className="muted small">Depth {event.callStack.length}. The newest call is on top.</p>
      {frames.length === 0 && <p className="empty">The function has returned.</p>}
      {frames.map((f, i) => (
        <div key={i} className={`frame ${i === 0 ? "is-top" : ""}`}>
          <span className="frame__fn">{f.fn}</span>(
          {Object.entries(f.args).map(([k, v], j) => (
            <span key={k}>
              {j > 0 && ", "}
              <span className="frame__arg">{k}</span>=<span className="frame__val">{formatValue(v, lang)}</span>
            </span>
          ))}
          )
        </div>
      ))}
    </div>
  );
}

function History() {
  const { trace, cursor, approach, source } = useCurrent();
  const seek = useApp((s) => s.seek);
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    listRef.current?.querySelector(".is-current")?.scrollIntoView({ block: "nearest" });
  }, [cursor]);
  if (!trace) return <p className="empty">No execution yet.</p>;
  const shown: TraceEvent[] = trace.events.slice(0, cursor + 1);
  return (
    <ol className="history" ref={listRef} data-testid="history">
      {shown.map((e) => (
        <li key={e.index} className={e.index === cursor ? "is-current" : ""}>
          <button onClick={() => seek(e.index)}>
            <span className="history__n">{e.index + 1}</span>
            <span className="history__line">L{source.lineOf[e.stepId] ?? "?"}</span>
            <span className="history__label">{approach.steps[e.stepId]?.label ?? e.stepId}</span>
            {e.changed.length > 0 && (
              <span className="history__changes">
                {e.changed
                  .filter((c) => typeof c.to !== "object" || c.to === null)
                  .map((c) => `${c.name}=${String(c.to)}`)
                  .join(" ")}
              </span>
            )}
          </button>
        </li>
      ))}
    </ol>
  );
}
