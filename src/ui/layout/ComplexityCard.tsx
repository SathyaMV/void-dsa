import { useState } from "react";
import { OpsChart } from "../learn/charts";
import { useCurrent } from "../hooks";

/** Complexity of the selected approach, what it means for this input, and measured growth. */
export function ComplexityCard() {
  const { approach, trace, problem } = useCurrent();
  const [chart, setChart] = useState(false);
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
      {chart ? (
        <>
          <p className="muted small">Measured by running {problem.approaches.length > 1 ? "every approach" : "the algorithm"} on random inputs of each size (3 runs averaged).</p>
          <OpsChart problem={problem} current={approach.id} />
        </>
      ) : (
        <button className="btn" onClick={() => setChart(true)} data-testid="show-growth">
          Show how the work grows with input size
        </button>
      )}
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
