import { useEffect, useState } from "react";
import { CATEGORIES, TOPICS } from "../../content/topics";
import { LANGUAGES, type LanguageId } from "../../engine/types";
import { confirmDiscard } from "../editor/CodePanel";
import { approachesFor, codeKey, useApp, type View } from "../../state/store";
import { useCurrent } from "../hooks";
import { IconCheck, IconClose, IconMenu, IconMoon, IconSplit, IconSun } from "../icons";

export function TopBar({ onMenu, showSplitToggle = false, compact = false }: { onMenu: () => void; showSplitToggle?: boolean; compact?: boolean }) {
  const theme = useApp((s) => s.theme);
  const setTheme = useApp((s) => s.setTheme);
  const landscapeSplit = useApp((s) => s.landscapeSplit);
  const view = useApp((s) => s.view);
  const setView = useApp((s) => s.setView);
  const topicId = useApp((s) => s.topicId);
  const setUi = useApp((s) => s.setUi);
  const topic = TOPICS[topicId];
  const category = CATEGORIES.find((c) => c.topics.includes(topicId))?.title;

  return (
    <header className="topbar">
      <button className="icon-btn icon-btn--ghost" onClick={onMenu} aria-label="Open topics" data-testid="open-topics">
        <IconMenu />
      </button>
      <div className="brand">
        <img src="./icon.svg" alt="" width={22} height={22} />
        {!compact && (
          <span className="brand__name">
            Void<span className="brand__accent">DSA</span>
          </span>
        )}
      </div>
      <nav className="crumbs" aria-label="Current topic">
        <span className="muted">{category}</span>
        <span className="crumbs__sep">/</span>
        <span>{topic?.title}</span>
      </nav>
      <div className="viewswitch" role="tablist" aria-label="Mode">
        {(["learn", "visualize"] as View[]).map((v) => (
          <button key={v} role="tab" aria-selected={view === v} className={`viewswitch__opt ${view === v ? "is-on" : ""}`} onClick={() => setView(v)} data-testid={`view-${v}`}>
            {v === "learn" ? "Learn" : "Visualize"}
          </button>
        ))}
      </div>
      <div className="topbar__right">
        {showSplitToggle && view === "visualize" && (
          <button
            className={`icon-btn icon-btn--ghost ${landscapeSplit ? "is-on" : ""}`}
            onClick={() => setUi({ landscapeSplit: !landscapeSplit })}
            aria-pressed={landscapeSplit}
            aria-label="Split screen"
            title="Split screen"
          >
            <IconSplit />
          </button>
        )}
        <button
          className="icon-btn icon-btn--ghost"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          title="Theme"
        >
          {theme === "dark" ? <IconSun /> : <IconMoon />}
        </button>
      </div>
    </header>
  );
}

export function Selectors({ withProblem = false }: { withProblem?: boolean }) {
  const lang = useApp((s) => s.lang);
  const setLang = useApp((s) => s.setLang);
  const selectApproach = useApp((s) => s.selectApproach);
  const customApproaches = useApp((s) => s.customApproaches);
  const userCode = useApp((s) => s.userCode);
  const { problem, approach } = useCurrent();
  const all = approachesFor(problem.id, customApproaches);
  const builtins = all.filter((a) => !a.custom);
  const mine = all.filter((a) => a.custom);
  const edited = (id: string) => userCode[codeKey(problem.id, id, lang)] !== undefined;
  return (
    <div className="selectors">
      {withProblem && (
        <div className="select select--static">
          <span className="select__label">Problem</span>
          <span className="select__value">{problem.title}</span>
        </div>
      )}
      <label className="select">
        <span className="select__label">Language</span>
        <select value={lang} onChange={(e) => confirmDiscard() && setLang(e.target.value as LanguageId)} data-testid="lang-select">
          {LANGUAGES.map((l) => (
            <option key={l.id} value={l.id}>
              {l.label}
            </option>
          ))}
        </select>
      </label>
      <label className="select">
        <span className="select__label">Approach</span>
        <select value={approach.id} onChange={(e) => confirmDiscard() && selectApproach(e.target.value)} data-testid="approach-select" disabled={all.length < 2}>
          {mine.length ? (
            <>
              <optgroup label="Approaches">
                {builtins.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                    {edited(a.id) ? " ✎" : ""}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Your approaches">
                {mine.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </optgroup>
            </>
          ) : (
            builtins.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
                {edited(a.id) ? " ✎" : ""}
              </option>
            ))
          )}
        </select>
      </label>
    </div>
  );
}

export function TopicDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const selectTopic = useApp((s) => s.selectTopic);
  const completed = useApp((s) => s.completed);
  const lessonsSeen = useApp((s) => s.lessonsSeen);
  const topicId = useApp((s) => s.topicId);
  const view = useApp((s) => s.view);
  const [q, setQ] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const total = Object.keys(TOPICS).length;
  const done = Object.values(TOPICS).filter((t) => lessonsSeen[t.id] && t.links.every((l) => completed[`${l.problemId}/${l.approachId}`])).length;
  const query = q.trim().toLowerCase();

  return (
    <div className={`drawer ${open ? "is-open" : ""}`} aria-hidden={!open}>
      <div className="drawer__scrim" onClick={onClose} />
      <aside className="drawer__panel" aria-label="Topics" role="dialog">
        <div className="drawer__head">
          <strong>Topics</strong>
          <span className="muted small">
            {done}/{total} complete
          </span>
          <button className="icon-btn icon-btn--ghost" onClick={onClose} aria-label="Close topics">
            <IconClose />
          </button>
        </div>
        <div className="drawer__search">
          <input placeholder="Search topics…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search topics" />
        </div>
        <div className="drawer__body">
          {CATEGORIES.map((c) => {
            const items = c.topics.map((id) => TOPICS[id]).filter((t) => t && (!query || t.title.toLowerCase().includes(query) || t.summary.toLowerCase().includes(query)));
            if (!items.length) return null;
            return (
              <section key={c.id} className="drawer__cat">
                <h3>{c.title}</h3>
                <ul>
                  {items.map((t) => {
                    if (!t) return null;
                    const runs = t.links.filter((l) => completed[`${l.problemId}/${l.approachId}`]).length;
                    const complete = lessonsSeen[t.id] && runs === t.links.length;
                    return (
                      <li key={`${c.id}-${t.id}`}>
                        <button
                          className={`topic ${t.id === topicId ? "is-active" : ""}`}
                          onClick={() => {
                            if (confirmDiscard()) selectTopic(t.id, view);
                            onClose();
                          }}
                          data-topic={t.id}
                        >
                          <span className="topic__text">
                            <span className="topic__title">{t.title}</span>
                            <span className="topic__summary">{t.summary}</span>
                          </span>
                          {complete ? (
                            <IconCheck width={16} height={16} className="topic__done" aria-label="complete" />
                          ) : (
                            <span className="topic__progress" title={`${runs} of ${t.links.length} visualizations completed`}>
                              {runs}/{t.links.length}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
