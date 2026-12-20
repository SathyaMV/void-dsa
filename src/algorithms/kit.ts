/**
 * Small helpers shared by algorithm traces and explanations, so each algorithm
 * file reads like the algorithm rather than like bookkeeping.
 */
import type { ArrayStructure, LanguageId, Op, TraceEvent, TypeKind, Value, VarEntry } from "../engine/types";

// ---------------------------------------------------------------- variables

export const v = (value: Value, kind: TypeKind, blockEnded = false): VarEntry => (blockEnded ? { value, kind, blockEnded } : { value, kind });

export interface VarOpts {
  /** Declared in a block that has ended (out of scope in JS/Java). */
  ended?: boolean;
  /** Different value in some languages. */
  alt?: Partial<Record<LanguageId, Value>>;
  /** Doesn't exist in these languages yet. */
  absentIn?: LanguageId[];
}

/** Build a VarMap, dropping entries whose value is undefined (not declared yet). */
export function vars(spec: Record<string, [Value | undefined, TypeKind] | [Value | undefined, TypeKind, VarOpts | boolean]>): Record<string, VarEntry> {
  const out: Record<string, VarEntry> = {};
  for (const [name, [value, kind, o]] of Object.entries(spec)) {
    if (value === undefined) continue;
    const opts: VarOpts = typeof o === "boolean" ? { ended: o } : (o ?? {});
    const e: { value: Value; kind: TypeKind; blockEnded?: boolean; alt?: Partial<Record<LanguageId, Value>>; absentIn?: LanguageId[] } = { value, kind };
    if (opts.ended) e.blockEnded = true;
    if (opts.alt && Object.keys(opts.alt).length) e.alt = opts.alt;
    if (opts.absentIn?.length) e.absentIn = opts.absentIn;
    out[name] = e;
  }
  return out;
}

/**
 * Per-language state of a counting for-loop variable.
 *  JS/Java `for (let i = a; i < b; i++)`: i is block-scoped and equals b on the failing check.
 *  Python `for i in range(a, b)`: i keeps its last value after the loop, or never exists if the range was empty.
 * `pyLast` is the last value Python assigned (undefined if none yet).
 */
export function loopVar(value: number | undefined, opts: { pyLast?: number | undefined; inLoop: boolean; ended?: boolean }): [Value | undefined, TypeKind, VarOpts] {
  const o: VarOpts = {};
  if (opts.ended) o.ended = true;
  if (!opts.inLoop || opts.ended) {
    if (opts.pyLast === undefined) o.absentIn = ["python"];
    else if (opts.pyLast !== value) o.alt = { python: opts.pyLast };
  }
  return [value, "int", o];
}

export function arrayStruct(s: Omit<ArrayStructure, "kind" | "pointers" | "tones"> & Partial<Pick<ArrayStructure, "pointers" | "tones">>): ArrayStructure {
  return { kind: "array", pointers: [], tones: {}, ...s };
}

/** Pointers for every defined index variable, e.g. ptrs({ i, j }). */
export function ptrs(spec: Record<string, number | undefined>) {
  return Object.entries(spec)
    .filter((e): e is [string, number] => e[1] !== undefined)
    .map(([name, index]) => ({ name, index }));
}

export const cmpOp = (left: Value, op: "<" | "<=" | "==" | "!=" | ">" | ">=", right: Value, result: boolean, leftLabel?: string, rightLabel?: string): Op => ({
  type: "compare",
  left,
  op,
  right,
  result,
  ...(leftLabel ? { leftLabel } : {}),
  ...(rightLabel ? { rightLabel } : {}),
});

export const checkOp = (text: string, result: boolean): Op => ({ type: "check", text, result });
export const assign = (...names: string[]): Op[] => names.map((name) => ({ type: "assign", name }));
export const ret = (value: Value): Op => ({ type: "return", value });

// -------------------------------------------------------------- loop wording

/**
 * Explain one evaluation of a counting for-loop header in the selected language.
 * `cond` is the C-style condition (e.g. "j < n - 1 - i"), `range` the Python range text.
 */
export function forText(lang: LanguageId, o: { v: string; value: number; first: boolean; holds: boolean; cond: string; range: string; step?: string }): string {
  if (lang === "python") {
    return o.holds
      ? `${o.first ? "The loop starts" : "The loop takes the next value"}: ${o.v} = ${o.value} from ${o.range}.`
      : `${o.range} has no more values, so the loop ends.`;
  }
  const start = o.first ? `${o.v} starts at ${o.value}.` : `${o.step ?? `${o.v}++`} makes ${o.v} = ${o.value}.`;
  return `${start} Is ${o.cond}? ${o.holds ? "Yes, so the loop body runs." : "No, so the loop ends."}`;
}

/** Explain one step of a for-each loop (`for (const x of xs)` / `for x in xs`). */
export function forEachText(o: { v: string; value: Value | undefined; holds: boolean; source: string }): string {
  return o.holds ? `${o.v} takes the next item of ${o.source}: ${o.v} = ${formatPlain(o.value)}.` : `There are no more items in ${o.source}, so the loop ends.`;
}

export const formatPlain = (x: Value | undefined): string =>
  x === undefined ? "—" : x === null ? "null" : typeof x === "string" ? `"${x}"` : Array.isArray(x) ? list(x) : String(x);

// -------------------------------------------------------------- explanations

export function num(e: TraceEvent, name: string): number {
  const x = e.vars[name]?.value;
  if (typeof x !== "number") throw new Error(`Step ${e.stepId}: variable "${name}" is not a number`);
  return x;
}

export function maybeNum(e: TraceEvent, name: string): number | undefined {
  const x = e.vars[name]?.value;
  return typeof x === "number" ? x : undefined;
}

export function arr(e: TraceEvent, name: string): number[] {
  const x = e.vars[name]?.value;
  if (!Array.isArray(x)) throw new Error(`Step ${e.stepId}: variable "${name}" is not an array`);
  return x as number[];
}

export function str(e: TraceEvent, name: string): string {
  const x = e.vars[name]?.value;
  if (typeof x !== "string") throw new Error(`Step ${e.stepId}: variable "${name}" is not a string`);
  return x;
}

export function val(e: TraceEvent, name: string): Value {
  const x = e.vars[name]?.value;
  if (x === undefined) throw new Error(`Step ${e.stepId}: variable "${name}" is missing`);
  return x;
}

/** The compare/check op's result for this event. */
export function result(e: TraceEvent): boolean {
  const op = e.ops.find((o) => o.type === "compare" || o.type === "check");
  if (!op || (op.type !== "compare" && op.type !== "check")) throw new Error(`Step ${e.stepId}: missing compare op`);
  return op.result;
}

export function returned(e: TraceEvent): Value {
  const op = e.ops.find((o) => o.type === "return");
  if (!op || op.type !== "return") throw new Error(`Step ${e.stepId}: missing return op`);
  return op.value;
}

/** Previous value of a variable that changed on this step. */
export function before(e: TraceEvent, name: string): Value | undefined {
  return e.changed.find((c) => c.name === name)?.from;
}

export const stat = (e: TraceEvent, label: string): number => Number(e.viz.stats.find((s) => s.label === label)?.value ?? 0);

export const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

export const yes = (b: boolean) => (b ? "Yes" : "No");

/** Show a list compactly: [1, 2, 3]. */
export const list = (xs: readonly Value[]) => `[${xs.map((x) => (typeof x === "string" ? `"${x}"` : String(x))).join(", ")}]`;

/** Seeded PRNG for reproducible random inputs (tests, charts). */
export function seeded(seed: number): () => number {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const randInt = (rand: () => number, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));

/** Metric that reads a counter from the final step's stats. */
export const finalStat = (label: string, unit = label.toLowerCase()) => ({
  label: unit,
  of: (t: { events: readonly TraceEvent[] }) => Number(t.events.at(-1)?.viz.stats.find((s) => s.label === label)?.value ?? 0),
});

/**
 * True if this is the first time `e.stepId` runs since the most recent `since` step
 * (e.g. the first check of an inner loop after the outer loop started a new pass).
 */
export function firstSince(e: { index: number; stepId: string }, events: readonly { stepId: string }[], since: string | readonly string[]): boolean {
  const s = typeof since === "string" ? [since] : since;
  for (let k = e.index - 1; k >= 0; k--) {
    const id = events[k]?.stepId;
    if (id === e.stepId) return false;
    if (id !== undefined && s.includes(id)) return true;
  }
  return true;
}

export type LoopState = "none" | "loop" | "check-fail" | "ended";
/** loopVar() for a variable tracked with a LoopState. */
export const loopVarS = (value: number | undefined, pyLast: number | undefined, state: LoopState) =>
  loopVar(value, { pyLast, inLoop: state === "loop", ended: state === "ended" });
