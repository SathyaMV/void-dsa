import { useCurrent } from "../hooks";

/** Complexity of the selected approach, plus what it means for the current input. */
export function ComplexityCard() {
  const { approach, trace } = useCurrent();
  const c = approach.complexity;
  const note = trace ? approach.complexityNote?.(trace) : null;
  return (
    <section className="complexity" data-testid="complexity">
      <div className="complexity__grid">
        <Cell label="Best" value={c.best} />
        <Cell label="Average" value={c.average} />
        <Cell label="Worst" value={c.worst} />
        <Cell label="Space" value={c.space} />
      </div>
      <p className="complexity__why">{c.why}</p>
      {note && <p className="complexity__live">{note}</p>}
    </section>
  );
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div className="complexity__cell">
      <span className="complexity__label">{label}</span>
      <span className="complexity__value">{value}</span>
    </div>
  );
}
