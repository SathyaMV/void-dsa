import { useEffect, useState } from "react";
import { useApp } from "../../state/store";
import { useCurrent } from "../hooks";
import { IconShuffle } from "../icons";

/** Custom input. Applying a new input resets execution and rebuilds the trace. */
export function InputEditor() {
  const { problem, approach, input } = useCurrent();
  const setInput = useApp((s) => s.setInput);
  const blocked = useApp((s) => s.blocked);
  const [raw, setRaw] = useState<Record<string, string>>(() => problem.input.toRaw(input));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [size, setSize] = useState<number>(() => Math.min(problem.input.sizeRange[1], 10));

  // Reflect external changes (problem switch, random, fix).
  useEffect(() => {
    setRaw(problem.input.toRaw(input));
    setErrors({});
  }, [problem, input]);

  const apply = () => {
    const res = problem.input.parse(raw);
    if (!res.ok) return setErrors(res.errors);
    setErrors({});
    setInput(res.input);
  };

  const dirty = JSON.stringify(raw) !== JSON.stringify(problem.input.toRaw(input));
  const [min, max] = problem.input.sizeRange;

  return (
    <form
      className="input-editor"
      onSubmit={(e) => {
        e.preventDefault();
        apply();
      }}
      data-testid="input-editor"
    >
      {problem.input.fields.map((f) => (
        <label key={f.key} className={`field ${errors[f.key] ? "has-error" : ""}`}>
          <span className="field__label">{f.label}</span>
          <input
            value={raw[f.key] ?? ""}
            placeholder={f.placeholder}
            onChange={(e) => setRaw({ ...raw, [f.key]: e.target.value })}
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            name={f.key}
          />
          {errors[f.key] ? <span className="field__error">{errors[f.key]}</span> : f.hint && <span className="field__hint">{f.hint}</span>}
        </label>
      ))}

      {blocked && approach.fix && (
        <div className="input-editor__blocked">
          <span>{blocked}</span>
          <button type="button" className="btn btn--accent" onClick={() => setInput(approach.fix!.apply(input))}>
            {approach.fix.label}
          </button>
        </div>
      )}

      <div className="input-editor__actions">
        <button type="submit" className="btn btn--accent" disabled={!dirty}>
          Run with this input
        </button>
        <span className="input-editor__random">
          <label className="small muted" htmlFor="rand-size">
            Size {size}
          </label>
          <input id="rand-size" type="range" min={min} max={max} value={size} onChange={(e) => setSize(Number(e.target.value))} />
          <button type="button" className="btn" onClick={() => setInput(problem.input.random(size))} title="Generate a random input of this size">
            <IconShuffle width={15} height={15} /> Random
          </button>
        </span>
      </div>
    </form>
  );
}
