import { useEffect } from "react";
import { CATEGORIES, findProblem } from "../../algorithms/catalog";
import { LANGUAGES, type LanguageId } from "../../engine/types";
import { useApp } from "../../state/store";
import { useCurrent } from "../hooks";
import { IconCheck, IconClose, IconMenu, IconMoon, IconSplit, IconSun } from "../icons";

export function TopBar({ onMenu, showSplitToggle = false }: { onMenu: () => void; showSplitToggle?: boolean }) {
  const theme = useApp((s) => s.theme);
  const setTheme = useApp((s) => s.setTheme);
  const landscapeSplit = useApp((s) => s.landscapeSplit);
  const setUi = useApp((s) => s.setUi);
  const { problem, approach } = useCurrent();
  const category = CATEGORIES.find((c) => c.id === problem.category)?.title;

  return (
    <header className="topbar">
      <button className="icon-btn icon-btn--ghost" onClick={onMenu} aria-label="Open topics">
        <IconMenu />
      </button>
      <div className="brand">
        <img src="./icon.svg" alt="" width={22} height={22} />
        <span className="brand__name">
          Void<span className="brand__accent">DSA</span>
        </span>
      </div>
      <nav className="crumbs" aria-label="Current topic">
        <span className="muted">{category}</span>
        <span className="crumbs__sep">/</span>
        <span>{approach.label}</span>
      </nav>
      <div className="topbar__right">
        {showSplitToggle && (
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

export function Selectors() {
  const lang = useApp((s) => s.lang);
  const setLang = useApp((s) => s.setLang);
  const selectApproach = useApp((s) => s.selectApproach);
  const { problem, approach } = useCurrent();
  return (
    <div className="selectors">
      <label className="select">
        <span className="select__label">Language</span>
        <select value={lang} onChange={(e) => setLang(e.target.value as LanguageId)} data-testid="lang-select">
          {LANGUAGES.map((l) => (
            <option key={l.id} value={l.id}>
              {l.label}
            </option>
          ))}
        </select>
      </label>
      <label className="select">
        <span className="select__label">Approach</span>
        <select value={approach.id} onChange={(e) => selectApproach(e.target.value)} data-testid="approach-select">
          {problem.approaches.map((a) => (
            <option key={a.id} value={a.id}>
              {a.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

export function TopicDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const selectProblem = useApp((s) => s.selectProblem);
  const completed = useApp((s) => s.completed);
  const { problem, approach } = useCurrent();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <div className={`drawer ${open ? "is-open" : ""}`} aria-hidden={!open}>
      <div className="drawer__scrim" onClick={onClose} />
      <aside className="drawer__panel" aria-label="Topics" role="dialog">
        <div className="drawer__head">
          <strong>Topics</strong>
          <button className="icon-btn icon-btn--ghost" onClick={onClose} aria-label="Close topics">
            <IconClose />
          </button>
        </div>
        <div className="drawer__body">
          {CATEGORIES.map((c) => (
            <section key={c.id} className="drawer__cat">
              <h3>{c.title}</h3>
              <ul>
                {c.topics.map((t) => {
                  const p = t.problemId ? findProblem(t.problemId) : undefined;
                  const active = p?.id === problem.id && t.approachId === approach.id;
                  const done = t.problemId && t.approachId && completed[`${t.problemId}/${t.approachId}`];
                  return (
                    <li key={t.title}>
                      {p ? (
                        <button
                          className={`topic ${active ? "is-active" : ""}`}
                          onClick={() => {
                            selectProblem(p.id, t.approachId);
                            onClose();
                          }}
                        >
                          {t.title}
                          {done && <IconCheck width={15} height={15} className="topic__done" aria-label="completed" />}
                        </button>
                      ) : (
                        <span className="topic topic--planned" title="Planned for a later phase">
                          {t.title}
                          <span className="chip chip--muted">planned</span>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </aside>
    </div>
  );
}
