import { formatRValue } from "../../engine/format";
import type { Value } from "../../engine/types";
import { useApp } from "../../state/store";
import { useCurrent } from "../hooks";
import { RunErrorCard } from "./RunErrorCard";

/** Runs the code on many inputs and compares with the reference answers. */
export function TestsCard() {
  const { problem, lang, shownCode } = useCurrent();
  const tests = useApp((s) => s.tests);
  const runTests = useApp((s) => s.runTests);
  const setInput = useApp((s) => s.setInput);
  const fresh = tests && tests.key === `${lang}|${shownCode}`;
  const cases = fresh ? tests.cases : [];
  const passed = cases.filter((c) => c.ok).length;
  const firstFail = cases.find((c) => !c.ok);
  const show = (v: unknown) => formatRValue((v ?? null) as Value, lang);
  const showInput = (i: unknown) =>
    Object.entries(problem.input.toRaw(i))
      .map(([k, v]) => `${k} = ${v}`)
      .join(", ");

  return (
    <div className="tests" data-testid="tests">
      <p className="muted small">Runs the code shown in the editor on the default input, your input and 10 random inputs, and compares the answers with the reference solution.</p>
      <button className="btn" onClick={() => void runTests()} disabled={tests?.status === "running"} data-testid="run-tests">
        {tests?.status === "running" ? "Running tests…" : fresh ? "Run tests again" : "Run tests"}
      </button>
      {fresh && tests.status === "done" && (
        <>
          <p className={`tests__summary ${passed === cases.length ? "is-pass" : "is-fail"}`} data-testid="tests-summary">
            {passed === cases.length ? `✓ All ${cases.length} tests passed` : `✗ ${passed} of ${cases.length} tests passed`}
          </p>
          <ol className="tests__list">
            {cases.map((c, i) => (
              <li key={i} className={c.ok ? "is-pass" : "is-fail"} title={showInput(c.input)}>
                <span className="tests__mark">{c.ok ? "✓" : "✗"}</span>
                <span className="tests__input">{showInput(c.input)}</span>
              </li>
            ))}
          </ol>
          {firstFail && (
            <div className="tests__fail" data-testid="tests-failure">
              <p className="tests__label">First failing input</p>
              <p className="tests__input">{showInput(firstFail.input)}</p>
              <p>
                <span className="muted">Expected </span>
                <code>{show(firstFail.expected)}</code>
              </p>
              {firstFail.error ? (
                <RunErrorCard error={firstFail.error} compact />
              ) : (
                <p>
                  <span className="muted">Got </span>
                  <code>{show(firstFail.got)}</code>
                </p>
              )}
              <button className="btn btn--small" onClick={() => setInput(firstFail.input)} data-testid="load-failing">
                Visualize this input
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
