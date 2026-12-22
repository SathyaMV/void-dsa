/**
 * Turns a RunResult from the learner's code into the same Trace/TraceEvent shape
 * the built-in approaches produce, so every panel (editor highlight, explanation,
 * variables, call stack, visualization) works unchanged.
 */
import { valueEquals } from "../engine/recorder";
import type { Frame, LanguageId, Op, Trace, TraceEvent, Value, VarChange, VarEntry } from "../engine/types";
import { formatRValue } from "../engine/format";
import { autoViz } from "./autoviz";
import type { RawStep, RunResult, RValue } from "./types";

export const stepIdOf = (line: number) => `L${line}`;
export const lineOfStep = (id: string) => Number(id.slice(1));

export interface UserTrace extends Trace {
  /** Printed output up to each event (index into stdout). */
  readonly outAt: readonly number[];
  readonly stdout: string;
}

const indent = (s: string) => s.length - s.trimStart().length;

/** End (exclusive) of the indented block that starts after `line` (Python). */
function blockEnd(lines: readonly string[], line: number): number {
  const base = indent(lines[line - 1] ?? "");
  for (let k = line; k < lines.length; k++) {
    const t = lines[k]!;
    if (!t.trim() || t.trim().startsWith("#")) continue;
    if (indent(t) <= base) return k + 1;
  }
  return lines.length + 1;
}

/** The condition text on an if/while/for line, for the true/false banner. */
export function conditionText(lineText: string, lang: LanguageId): string | null {
  const t = lineText.trim();
  if (lang === "python") {
    const m = /^(?:if|elif|while)\s+(.+?):\s*(#.*)?$/.exec(t);
    return m ? m[1]! : null;
  }
  const kw = /^(?:\}\s*else\s+)?(if|while|for)\s*\(/.exec(t);
  if (!kw) {
    const dw = /^\}?\s*while\s*\((.*)\)\s*;?\s*$/.exec(t);
    return dw ? dw[1]! : null;
  }
  let depth = 0;
  const start = t.indexOf("(", kw.index);
  for (let i = start; i < t.length; i++) {
    if (t[i] === "(") depth++;
    if (t[i] === ")") {
      depth--;
      if (depth === 0) {
        const inner = t.slice(start + 1, i);
        if (kw[1] === "for") {
          const parts = inner.split(";");
          return parts.length === 3 ? (parts[1]!.trim() || "true") : null;
        }
        return inner.trim();
      }
    }
  }
  return null;
}

const displayValue = (v: RValue | undefined, lang: LanguageId): Value => {
  if (v === undefined) return null;
  if (v === null || typeof v !== "object") return v as Value;
  if (v.$t === "char") return v.v;
  if (v.$t === "float") return v.v;
  return formatRValue(v as Value, lang);
};

function typeLabelFor(t: string, lang: LanguageId): string {
  if (lang === "javascript") return t === "Array" ? "array" : t;
  if (lang === "python") return t;
  return t;
}

interface Ev {
  /** Line the event is about. */
  readonly line: number;
  readonly kind: "line" | "return" | "finish";
  /** Program state to show: after the line ran (when known). */
  readonly state: RawStep;
  /** The raw step at this line (for conditions and return values). */
  readonly src: RawStep;
  readonly srcIndex: number;
  /** The line calls a function that runs next. */
  readonly calls: boolean;
}

/**
 * Tracers record each line BEFORE it runs. The built-in traces (and learners)
 * think of a step as "this line ran, and here's the result", so each line event
 * shows the state at the next step of the same call. A line that calls a
 * function shows the state before the call, and once the call returns a
 * "finish" event shows the line again with its result in place.
 */
function events(steps: readonly RawStep[]): Ev[] {
  const out: Ev[] = [];
  steps.forEach((st, k) => {
    const depth = st.frames.length;
    const next = steps[k + 1];
    if (st.kind === "return") {
      out.push({ line: st.line, kind: "return", state: st, src: st, srcIndex: k, calls: false });
      // Back in the caller: its calling line has finished.
      if (next && next.frames.length === depth - 1 && depth >= 2) {
        const callerLine = st.frames[depth - 2]!.line;
        out.push({ line: callerLine, kind: "finish", state: next, src: next, srcIndex: k + 1, calls: false });
      }
      return;
    }
    if (next && next.frames.length === depth && next.kind === "line") out.push({ line: st.line, kind: "line", state: next, src: st, srcIndex: k, calls: false });
    else if (next && next.frames.length === depth && next.kind === "return") out.push({ line: st.line, kind: "line", state: next, src: st, srcIndex: k, calls: false });
    else out.push({ line: st.line, kind: "line", state: st, src: st, srcIndex: k, calls: !!next && next.frames.length > depth });
  });
  return out;
}

export function toTrace(res: RunResult, code: string, lang: LanguageId): UserTrace {
  const lines = code.replace(/\r\n/g, "\n").split("\n");
  const result: TraceEvent[] = [];
  const outAt: number[] = [];
  let prevArrays: Map<string, Value[]> | undefined;
  /** args of each frame on the stack, captured at its first step. */
  const argsStack: { fn: string; args: Record<string, Value> }[] = [];
  let lastLen = 0;
  let lastWasReturn = false;
  const steps = res.steps;

  for (const [index, ev] of events(steps).entries()) {
    const st = ev.state;
    // Frames whose function returned are gone; new frames record their arguments.
    if (lastWasReturn) argsStack.length = Math.min(argsStack.length, lastLen - 1);
    argsStack.length = Math.min(argsStack.length, st.frames.length);
    const top0 = st.frames[st.frames.length - 1];
    if (top0 && argsStack.length === st.frames.length && argsStack[argsStack.length - 1]!.fn !== top0.fn) argsStack.length--;
    for (let d = argsStack.length; d < st.frames.length; d++) {
      const f = st.frames[d]!;
      argsStack[d] = { fn: f.fn, args: Object.fromEntries(f.vars.filter((v) => v.name !== "this" && v.name !== "self").map((v) => [v.name, v.value as Value])) };
    }
    lastLen = st.frames.length;
    lastWasReturn = ev.kind === "return";

    const top = st.frames[st.frames.length - 1];
    const vars: Record<string, VarEntry> = {};
    for (const v of top?.vars ?? []) vars[v.name] = { value: v.value as Value, kind: "dynamic", typeLabel: typeLabelFor(v.type, lang) };
    const callStack: Frame[] = st.frames.map((f, d) => ({ fn: f.fn, args: argsStack[d]?.args ?? {} }));
    const lineText = lines[ev.line - 1] ?? "";
    const ops: Op[] = [];
    if (ev.kind === "return") ops.push({ type: "return", value: displayValue(ev.src.returned, lang) });
    else if (ev.kind === "line") {
      let cond = ev.src.cond;
      if (cond === undefined && lang === "python" && /^\s*(if|elif|while)\b/.test(lineText)) {
        const depth = ev.src.frames.length;
        const next = steps.slice(ev.srcIndex + 1).find((s) => s.frames.length <= depth);
        if (next && next.frames.length === depth && next.kind === "line") cond = next.line > ev.line && next.line < blockEnd(lines, ev.line);
        else if (next && next.frames.length === depth && next.kind === "return") cond = next.line > ev.line && next.line < blockEnd(lines, ev.line);
      }
      const text = conditionText(lineText, lang);
      if (cond !== undefined && text) ops.push({ type: "check", text, result: cond });
    }
    const { viz, focus, arrays } = autoViz({
      frames: st.frames,
      lang,
      code,
      lineText,
      ...(prevArrays ? { prevArrays } : {}),
      ...(ev.kind === "return" ? { returned: ev.src.returned } : {}),
    });
    prevArrays = arrays;
    // Changes since the previous event of the same call.
    const depth = st.frames.length;
    let prev: TraceEvent | undefined;
    for (let k = result.length - 1; k >= 0; k--) {
      const d = result[k]!.callStack.length;
      if (d === depth) {
        prev = result[k];
        break;
      }
      if (d < depth) break;
    }
    const changed: VarChange[] = [];
    if (prev) for (const [name, e] of Object.entries(vars)) if (!valueEquals(prev.vars[name]?.value, e.value)) changed.push({ name, from: prev.vars[name]?.value, to: e.value });
    result.push({ index, stepId: stepIdOf(ev.line), vars, changed, callStack, viz, ops, focus, ...(ev.calls ? { calls: true } : {}), ...(ev.kind === "finish" ? { finish: true } : {}) } as TraceEvent);
    outAt.push(st.out);
  }
  return { events: result, result: (res.result ?? null) as Value, outAt, stdout: res.stdout };
}
