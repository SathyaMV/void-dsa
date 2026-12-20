import { effectiveValue, isReferenceKind } from "../../engine/format";
import { valueEquals } from "../../engine/recorder";
import type { LanguageId, TraceEvent, Value, VarChange } from "../../engine/types";

/** The previous step of the SAME function call (skipping over any calls it made). */
export function prevInFrame(events: readonly TraceEvent[], index: number): TraceEvent | undefined {
  const depth = events[index]?.callStack.length ?? 0;
  for (let k = index - 1; k >= 0; k--) {
    const d = events[k]!.callStack.length;
    if (d === depth) return events[k];
    if (d < depth) return undefined;
  }
  return undefined;
}

/**
 * Variable changes as the selected language sees them.
 *  - Values can differ per language (Python's loop variables keep their last value).
 *  - A block-scoped variable (e.g. `const mid` in a loop body) is a brand-new
 *    variable on each pass in JavaScript and Java, so it reads as "created".
 *  - Variables that went out of scope in JS/Java are not reported as changes.
 */
export function languageChanges(event: TraceEvent, prev: TraceEvent | undefined, lang: LanguageId): VarChange[] {
  const out: VarChange[] = [];
  const names = new Set([...Object.keys(event.vars), ...Object.keys(prev?.vars ?? {})]);
  for (const name of names) {
    const cur = event.vars[name];
    const old = prev?.vars[name];
    const visible = (e: typeof cur) => e !== undefined && effectiveValue(e, lang) !== undefined && !(e.blockEnded && lang !== "python");
    const to: Value | undefined = visible(cur) ? effectiveValue(cur, lang) : undefined;
    let from: Value | undefined = visible(old) ? effectiveValue(old, lang) : undefined;
    if (to === undefined && from === undefined) continue;
    if (to === undefined) continue; // went out of scope: not a change the code made
    if (old?.blockEnded && lang !== "python") from = undefined;
    if (from === undefined && prev === undefined) continue;
    if (!valueEquals(from, to)) out.push({ name, from, to });
  }
  return out;
}

export { isReferenceKind };
