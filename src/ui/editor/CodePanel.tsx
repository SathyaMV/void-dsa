import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LANGUAGES } from "../../engine/types";
import { baseApproach, useApp } from "../../state/store";
import { lineInfo, useCurrent } from "../hooks";
import { explainEvent, staticExplanation } from "../explain/explainEvent";
import { RichText } from "../explain/RichText";
import { RunErrorCard } from "./RunErrorCard";
import { CodeEditor } from "./CodeEditor";
import { usePythonStatus } from "./usePythonStatus";

/** Ask before throwing away unsaved edits. */
export function confirmDiscard(): boolean {
  const s = useApp.getState();
  if (!s.editing || s.draft === null) return true;
  return window.confirm("Discard your unsaved code changes?");
}

/** Code editor plus the hover explanation tooltip, the edit toolbar and errors. */
export function CodePanel({ touch = false }: { touch?: boolean }) {
  const { approach, source, range, lang, trace, cursor, input, shownCode } = useCurrent();
  const hoverLine = useApp((s) => s.hoverLine);
  const setHoverLine = useApp((s) => s.setHoverLine);
  const runToLine = useApp((s) => s.runToLine);
  const editing = useApp((s) => s.editing);
  const setDraft = useApp((s) => s.setDraft);
  const runDraft = useApp((s) => s.runDraft);
  const saveDraft = useApp((s) => s.saveDraft);
  const runError = useApp((s) => s.runError);
  const runInfo = useApp((s) => s.runInfo);
  const ranCode = useApp((s) => s.ranCode);
  const draftRun = useApp((s) => s.draftRun);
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
    if (hoverLine === null || !trace || touch || editing) return null;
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
  }, [hoverLine, trace, approach, lang, cursor, input, touch, editing]);

  return (
    <div className="code-panel">
      <EditBar touch={touch} />
      <CodeEditor
        code={shownCode}
        lang={lang}
        currentRange={range}
        hoverLine={touch ? null : hoverLine}
        executableLines={executable}
        onHoverLine={onHoverLine}
        onClickLine={runToLine}
        editable={editing}
        onChange={setDraft}
        errorLine={runError?.line ?? null}
        onRun={runDraft}
        onSave={saveDraft}
        showExecution={editing && draftRun && ranCode === shownCode}
      />
      {runError && <RunErrorCard error={runError} />}
      {runInfo && runInfo.warnings.length > 0 && !runError && (
        <ul className="run-warnings" data-testid="run-warnings">
          {runInfo.warnings.slice(0, 3).map((w, i) => (
            <li key={i}>
              <span className="run-warnings__line">Line {w.line}</span> {w.message}
            </li>
          ))}
        </ul>
      )}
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

/** Edit / Run / Save / Reset, and where the code on screen comes from. */
function EditBar({ touch }: { touch: boolean }) {
  const { approach, lang, active, dirty } = useCurrent();
  const editing = useApp((s) => s.editing);
  const running = useApp((s) => s.running);
  const draftRun = useApp((s) => s.draftRun);
  const startEdit = useApp((s) => s.startEdit);
  const runDraft = useApp((s) => s.runDraft);
  const saveDraft = useApp((s) => s.saveDraft);
  const cancelEdit = useApp((s) => s.cancelEdit);
  const resetToOriginal = useApp((s) => s.resetToOriginal);
  const setDraft = useApp((s) => s.setDraft);
  const saveAsNew = useApp((s) => s.saveAsNew);
  const renameCustom = useApp((s) => s.renameCustom);
  const deleteCustom = useApp((s) => s.deleteCustom);
  const setMobileTab = useApp((s) => s.setMobileTab);
  const py = usePythonStatus();
  const [naming, setNaming] = useState<null | "new" | "rename">(null);
  const [name, setName] = useState("");
  const menu = useRef<HTMLDetailsElement>(null);
  const langLabel = LANGUAGES.find((l) => l.id === lang)?.label ?? lang;
  const isCustom = active.kind === "user" && active.origin === "custom";
  const isSaved = active.kind === "user" && active.origin === "saved";
  const original = useOriginalCode();

  useEffect(() => {
    if (naming) setName(naming === "rename" ? approach.label : `My ${approach.label.toLowerCase()}`);
  }, [naming, approach.label]);

  const closeMenu = () => menu.current?.removeAttribute("open");
  const status = running ? (lang === "python" && py === "loading" ? "Starting Python… (the first run takes a few seconds)" : "Running your code…") : null;
  const chip = editing ? (dirty ? "Editing · unsaved" : "Editing") : isCustom ? "Your approach" : isSaved ? "Your edited code" : "Original code";

  const run = () => {
    runDraft();
    if (touch) setMobileTab("visual");
  };

  return (
    <div className="editbar" data-testid="editbar">
      <span className={`editbar__chip ${editing ? "is-editing" : isCustom || isSaved ? "is-user" : ""}`} data-testid="code-origin">
        {chip}
      </span>
      {status && (
        <span className="editbar__status" role="status" data-testid="run-status">
          <span className="spinner" aria-hidden /> {status}
        </span>
      )}
      {!status && editing && draftRun && <span className="editbar__status muted">Showing your unsaved version</span>}
      <div className="editbar__actions">
        {!editing ? (
          <>
            <button className="btn btn--small" onClick={startEdit} data-testid="edit-code" title="Edit this code and run your version">
              ✎ Edit
            </button>
            {(isSaved || (isCustom && active.code !== original)) && (
              <button
                className="btn btn--small btn--ghost"
                data-testid="reset-code"
                onClick={() => window.confirm(`Reset ${approach.label} (${langLabel}) to the original code? Your saved version will be deleted.`) && resetToOriginal()}
              >
                ↺ Original
              </button>
            )}
          </>
        ) : (
          <>
            <button className="btn btn--small btn--primary" onClick={run} disabled={running} data-testid="run-code" title="Run your code (Ctrl+Enter)">
              ▶ Run
            </button>
            <button className="btn btn--small" onClick={saveDraft} data-testid="save-code" title="Keep this version: the visualizer will use it from now on (Ctrl+S)">
              Save
            </button>
            <button className="btn btn--small btn--ghost" onClick={() => (!dirty || window.confirm("Discard your unsaved changes?")) && cancelEdit()} data-testid="cancel-edit">
              Cancel
            </button>
          </>
        )}
        <details className="menu" ref={menu}>
          <summary className="btn btn--small btn--ghost" aria-label="More code actions" data-testid="code-menu">
            ⋯
          </summary>
          <div className="menu__list" role="menu">
            <button role="menuitem" onClick={() => (setNaming("new"), closeMenu())} data-testid="save-as-new">
              Save as a new approach…
            </button>
            {editing && (
              <button role="menuitem" onClick={() => (setDraft(original), closeMenu())} data-testid="load-original">
                Load the original code into the editor
              </button>
            )}
            {isCustom && (
              <>
                <button role="menuitem" onClick={() => (setNaming("rename"), closeMenu())}>
                  Rename this approach…
                </button>
                <button role="menuitem" className="danger" onClick={() => (closeMenu(), window.confirm(`Delete "${approach.label}" in every language? This can't be undone.`) && deleteCustom(approach.id))}>
                  Delete this approach
                </button>
              </>
            )}
            <button
              role="menuitem"
              onClick={() => {
                closeMenu();
                void navigator.clipboard?.writeText(useApp.getState().draft ?? document.querySelector(".code-editor .cm-content")?.textContent ?? "");
              }}
            >
              Copy code
            </button>
          </div>
        </details>
      </div>
      {naming && (
        <form
          className="editbar__name"
          onSubmit={(e) => {
            e.preventDefault();
            if (naming === "new") saveAsNew(name);
            else renameCustom(approach.id, name);
            setNaming(null);
          }}
        >
          <label>
            <span>{naming === "new" ? "Name your approach" : "New name"}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} autoFocus maxLength={60} data-testid="approach-name" />
          </label>
          <button className="btn btn--small btn--primary" type="submit" data-testid="approach-name-save">
            Save
          </button>
          <button className="btn btn--small btn--ghost" type="button" onClick={() => setNaming(null)}>
            Cancel
          </button>
        </form>
      )}
    </div>
  );
}

/** The built-in code for the current approach and language (what "Original" restores). */
function useOriginalCode(): string {
  const problemId = useApp((s) => s.problemId);
  const approachId = useApp((s) => s.approachId);
  const customApproaches = useApp((s) => s.customApproaches);
  const lang = useApp((s) => s.lang);
  return useMemo(() => baseApproach({ problemId, approachId, customApproaches }).sources[lang].code, [problemId, approachId, customApproaches, lang]);
}
