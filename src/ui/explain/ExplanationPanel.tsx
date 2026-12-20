import { formatValue } from "../../engine/format";
import { useApp } from "../../state/store";
import { describeFocus, joinList, useCurrent } from "../hooks";
import { IconChevron } from "../icons";
import { explainEvent } from "./explainEvent";
import { languageChanges } from "./changes";
import { RichText } from "./RichText";

/** What the current line just did, generated from the live execution state. */
export function ExplanationPanel({ collapsible = false }: { collapsible?: boolean }) {
  const { event, approach, lang, line, trace, input } = useCurrent();
  const open = useApp((s) => s.explainOpen);
  const setUi = useApp((s) => s.setUi);
  if (!event || !trace) return null;
  const ex = explainEvent(approach, event, lang, input, trace.events);
  const isOpen = !collapsible || open;
  const visual = describeFocus(event.focus);
  const changes = languageChanges(event, trace.events[event.index - 1], lang);

  return (
    <section className={`explain ${isOpen ? "is-open" : ""}`} aria-live="polite" data-testid="explanation">
      <header className="explain__head" onClick={collapsible ? () => setUi({ explainOpen: !open }) : undefined}>
        <span className="explain__line">Line {line ?? "?"}</span>
        <h2 className="explain__title">{ex.label}</h2>
        <span className="explain__step muted">
          Step {event.index + 1} of {trace.events.length}
        </span>
        {collapsible && (
          <button className="explain__toggle" aria-expanded={open} aria-label={open ? "Collapse explanation" : "Expand explanation"}>
            <IconChevron style={{ transform: open ? "rotate(180deg)" : undefined }} />
          </button>
        )}
      </header>
      {isOpen && (
        <div className="explain__body">
          <p className="explain__what">
            <RichText text={ex.what} />
          </p>
          {changes.length > 0 && event.index > 0 && (
            <ul className="explain__changes" aria-label="Changed variables">
              {changes.map((c) => (
                <li key={c.name}>
                  <code>{c.name}</code>{" "}
                  {c.from === undefined ? (
                    <>
                      created <span className="to">{formatValue(c.to, lang)}</span>
                    </>
                  ) : c.to === undefined ? (
                    <>removed</>
                  ) : (
                    <>
                      <span className="from">{formatValue(c.from, lang)}</span> → <span className="to">{formatValue(c.to, lang)}</span>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
          <details className="explain__more">
            <summary>Why is this line needed?</summary>
            <p>
              <RichText text={ex.why} />
            </p>
            {visual.length > 0 && <p className="muted">In the visualization: {joinList(visual)} {visual.length === 1 ? "is" : "are"} highlighted.</p>}
          </details>
          {ex.note && (
            <p className="explain__note">
              <span className="explain__note-lang">{lang === "javascript" ? "JS" : lang === "java" ? "Java" : "Python"}</span>
              <RichText text={ex.note} />
            </p>
          )}
        </div>
      )}
    </section>
  );
}
