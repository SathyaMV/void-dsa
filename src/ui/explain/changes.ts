import type { LanguageId, TraceEvent, VarChange } from "../../engine/types";

/**
 * Variable changes as the selected language sees them. A block-scoped variable
 * (e.g. `const mid` inside a loop body) is a brand-new variable on each pass in
 * JavaScript and Java, so its first assignment reads as "created", not "4 → 7".
 * In Python the same variable is simply reassigned.
 */
export function languageChanges(event: TraceEvent, prev: TraceEvent | undefined, lang: LanguageId): VarChange[] {
  if (lang === "python" || !prev) return [...event.changed];
  return event.changed.map((c) => (prev.vars[c.name]?.blockEnded && c.to !== undefined ? { name: c.name, from: undefined, to: c.to } : c));
}
