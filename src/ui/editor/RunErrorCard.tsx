import type { RunError } from "../../runtime/types";
import { useApp } from "../../state/store";

const TITLES: Record<RunError["kind"], string> = {
  syntax: "Syntax error",
  compile: "Compile error",
  runtime: "Error while running",
  timeout: "Stopped: took too long",
  "step-limit": "Stopped: too many steps",
  entry: "Can't run your code",
  unsupported: "Not supported yet",
  internal: "Something went wrong",
};

/** A compile or runtime error from the learner's code, with the line and a hint. */
export function RunErrorCard({ error, compact = false }: { error: RunError; compact?: boolean }) {
  const editing = useApp((s) => s.editing);
  const startEdit = useApp((s) => s.startEdit);
  const lines = error.message.split("\n");
  const showName = error.kind === "runtime" || error.kind === "syntax";
  return (
    <section className={`run-error run-error--${error.kind} ${compact ? "is-compact" : ""}`} role="alert" data-testid="run-error">
      <header className="run-error__head">
        <span className="run-error__title">{TITLES[error.kind]}</span>
        {error.line ? <span className="run-error__line">Line {error.line}{error.col ? `:${error.col}` : ""}</span> : null}
      </header>
      <p className="run-error__msg">
        {showName && error.name && <code className="run-error__name">{error.name}</code>}
        {showName && error.name && lines[0] ? ": " : ""}
        {lines[0]}
      </p>
      {lines.length > 1 && <pre className="run-error__detail">{lines.slice(1).join("\n")}</pre>}
      {error.hint && <p className="run-error__hint">{error.hint}</p>}
      {!compact && !editing && (error.kind === "syntax" || error.kind === "compile" || error.kind === "entry" || error.kind === "unsupported") && (
        <button className="btn btn--small" onClick={startEdit}>
          ✎ Fix it
        </button>
      )}
    </section>
  );
}
