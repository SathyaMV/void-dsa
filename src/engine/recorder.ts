import type { Frame, Op, Trace, TraceEvent, Value, VarChange, VarMap, VizFrame } from "./types";

export interface StepInput {
  readonly vars: VarMap;
  readonly viz: VizFrame;
  readonly ops?: readonly Op[];
  readonly focus?: readonly string[];
}

/** Hard cap so a bad input can never freeze the UI or exhaust memory. */
export const MAX_EVENTS = 5000;

export class TraceLimitError extends Error {
  constructor() {
    super(`Execution exceeded ${MAX_EVENTS} steps. Try a smaller input.`);
    this.name = "TraceLimitError";
  }
}

/**
 * Records the execution of an instrumented algorithm as an immutable list of events.
 *
 * Each event stores a full snapshot (variables + visual state), so moving the
 * cursor backwards is exact: we simply render an earlier snapshot. Inputs are
 * small (capped by each algorithm's input schema), so snapshots are cheap.
 */
export class Recorder {
  private readonly events: TraceEvent[] = [];
  private readonly stack: Frame[] = [];
  /** Last variables seen in each active frame, so changes are diffed within the same call. */
  private readonly prevVars: VarMap[] = [{}];

  call(fn: string, args: Record<string, Value>): void {
    this.stack.push({ fn, args: deepFreeze(structuredClone(args)) });
    this.prevVars.push({});
  }

  ret(): void {
    this.stack.pop();
    if (this.prevVars.length > 1) this.prevVars.pop();
  }

  step(stepId: string, input: StepInput): void {
    if (this.events.length >= MAX_EVENTS) throw new TraceLimitError();
    const vars = deepFreeze(structuredClone(input.vars));
    const event: TraceEvent = deepFreeze({
      index: this.events.length,
      stepId,
      vars,
      changed: diffVars(this.prevVars[this.prevVars.length - 1] ?? {}, vars),
      callStack: [...this.stack],
      viz: structuredClone(input.viz),
      ops: structuredClone(input.ops ?? []),
      focus: [...(input.focus ?? [])],
    });
    this.events.push(event);
    this.prevVars[this.prevVars.length - 1] = vars;
  }

  finish(result: Value): Trace {
    return Object.freeze({ events: Object.freeze([...this.events]), result });
  }
}

export function diffVars(prev: VarMap, next: VarMap): VarChange[] {
  const changes: VarChange[] = [];
  for (const name of Object.keys(next)) {
    const before = prev[name]?.value;
    const after = next[name]?.value;
    if (!valueEquals(before, after)) changes.push({ name, from: before, to: after });
  }
  for (const name of Object.keys(prev)) {
    if (!(name in next)) changes.push({ name, from: prev[name]?.value, to: undefined });
  }
  return changes;
}

export function valueEquals(a: Value | undefined, b: Value | undefined): boolean {
  if (a === b) return true;
  if (a === undefined || b === undefined || a === null || b === null) return false;
  if (typeof a !== "object" || typeof b !== "object") return false;
  return JSON.stringify(a) === JSON.stringify(b);
}

function deepFreeze<T>(obj: T): T {
  if (obj && typeof obj === "object" && !Object.isFrozen(obj)) {
    Object.freeze(obj);
    for (const v of Object.values(obj as Record<string, unknown>)) deepFreeze(v);
  }
  return obj;
}
