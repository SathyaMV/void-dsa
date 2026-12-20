import { useMemo } from "react";
import { useApp } from "../../state/store";
import { useCurrent } from "../hooks";
import { metricLabel, metricOf } from "./charts";

/** Every approach to the current problem side by side, measured on the current input. */
export function CompareCard() {
  const { problem, approach, input } = useCurrent();
  const selectApproach = useApp((s) => s.selectApproach);
  const rows = useMemo(
    () =>
      problem.approaches.map((a) => {
        const blocked = a.precondition?.(input) ?? null;
        let measured: string;
        if (blocked) measured = "—";
        else {
          try {
            const t = a.run(input);
            measured = `${metricOf(a, t).toLocaleString()} ${metricLabel(a)}`;
          } catch {
            measured = "too many steps";
          }
        }
        return { a, measured, blocked };
      }),
    [problem, input],
  );
  if (problem.approaches.length < 2) return <p className="muted small compare__single">This problem has one approach. See the Complexity card for its cost.</p>;
  return (
    <div className="compare" data-testid="compare">
      {problem.comparison && <p className="compare__text">{problem.comparison}</p>}
      <div className="compare__scroll">
        <table className="compare__table">
          <thead>
            <tr>
              <th>Approach</th>
              <th>Best</th>
              <th>Average</th>
              <th>Worst</th>
              <th>Space</th>
              <th>Your input</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ a, measured, blocked }) => (
              <tr key={a.id} className={a.id === approach.id ? "is-current" : ""}>
                <td>
                  <button className="linkbtn" onClick={() => selectApproach(a.id)} disabled={a.id === approach.id}>
                    {a.label}
                  </button>
                </td>
                <td>{a.complexity.best}</td>
                <td>{a.complexity.average}</td>
                <td>{a.complexity.worst}</td>
                <td>{a.complexity.space}</td>
                <td title={blocked ?? undefined}>{measured}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
