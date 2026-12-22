import { useEffect, useRef } from "react";
import { effectiveValue, formatRValue, formatVar, isReferenceEntry, isRefValue, typeLabel } from "../../engine/format";
import type { LanguageId, TraceEvent } from "../../engine/types";
import { type InspectorTab, useApp } from "../../state/store";
import { languageChanges, prevInFrame } from "../explain/changes";
import { useCurrent } from "../hooks";

const TABS: { id: InspectorTab; label: string }[] = [
  { id: "variables", label: "Variables" },
  { id: "stack", label: "Call stack" },
  { id: "history", label: "History" },
];

export function Inspector({ embedded = false }: { embedded?: boolean }) {
  const storedTab = useApp((s) => s.inspectorTab);
  const runInfo = useApp((s) => s.runInfo);
  const tabs = runInfo ? [...TABS, { id: "output" as InspectorTab, label: "Output" }] : TABS;
  const tab = storedTab === "output" && !runInfo ? "variables" : storedTab;
  const open = useApp((s) => s.inspectorOpen);
  const setUi = useApp((s) => s.setUi);
  const isOpen = embedded || open;

  return (
    <section className={`inspector ${isOpen ? "is-open" : ""}`} aria-label="Execution state">
      <div className="inspector__tabs" role="tablist">
        {tabs.map((t) => (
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
          {tab === "output" && <Output />}
        </div>
      )}
    </section>
  );
}

function Variables() {
  const { event, lang, trace } = useCurrent();
  if (!event || !trace) return <p className="empty">No execution yet.</p>;
  const changed = new Map(languageChanges(event, prevInFrame(trace.events, event.index), lang).map((c) => [c.name, c]));
  const names = Object.keys(event.vars).filter((n) => effectiveValue(event.vars[n], lang) !== undefined);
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
              <td className="vars__type">{typeLabel(v.kind, lang, v)}</td>
              <td className="vars__value">
                {c && c.from !== undefined && !isReferenceEntry(v) && !(v.kind === "dynamic" && isRefValue(c.from)) && (
                  <>
                    <span className="vars__from">{formatVar({ ...v, value: c.from, alt: undefined, absentIn: undefined }, lang)}</span>
                    <span className="vars__arrow">→</span>
                  </>
                )}
                <span className="vars__to">{formatVar(v, lang)}</span>
                {c && c.from === undefined && <span className="chip chip--new">new</span>}
                {c && c.from !== undefined && isReferenceEntry(v) && <span className="chip chip--new">changed</span>}
                {isReferenceEntry(v) && v.value !== null && (
                  <span className="chip" title="Objects like arrays, lists, maps and nodes live on the heap. The variable holds a reference to them, so passing it to a function doesn't copy anything.">
                    reference
                  </span>
                )}
                {v.blockEnded && <ScopeChip lang={lang} name={name} />}
              </td>
            </tr>
          );
        })}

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
              <span className="frame__arg">{k}</span>=<span className="frame__val">{shorten(formatRValue(v, lang))}</span>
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
                  .filter((c) => c.to === null || typeof c.to !== "object" || !isRefValue(c.to))
                  .map((c) => `${c.name}=${shorten(formatRValue(c.to ?? null, "javascript"), 16)}`)
                  .join(" ")}
              </span>
            )}
          </button>
        </li>
      ))}
    </ol>
  );
}

const shorten = (s: string, n = 40) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** What the learner's code printed, up to the current step. */
function Output() {
  const runInfo = useApp((s) => s.runInfo);
  const { cursor, trace } = useCurrent();
  if (!runInfo) return null;
  const upto = trace && runInfo.outAt.length ? (runInfo.outAt[Math.min(cursor, runInfo.outAt.length - 1)] ?? runInfo.stdout.length) : runInfo.stdout.length;
  const atEnd = !trace || cursor >= trace.events.length - 1;
  const text = runInfo.stdout.slice(0, atEnd ? runInfo.stdout.length : upto);
  return (
    <div className="output" data-testid="output">
      {text ? <pre>{text}</pre> : <p className="empty">Nothing printed {atEnd ? "" : "yet"}. Use {"print(...)"}, {"console.log(...)"} or {"System.out.println(...)"} to see values here.</p>}
      <p className="muted small">Ran in {Math.max(1, Math.round(runInfo.ms))} ms{trace ? ` · ${trace.events.length.toLocaleString("en-US")} steps` : ""}.</p>
    </div>
  );
}
