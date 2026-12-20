import type { AnyApproach } from "../../algorithms/types";
import type { LanguageId, TraceEvent } from "../../engine/types";

export interface Explanation {
  label: string;
  what: string;
  why: string;
  note?: string;
}

/** Builds the explanation for one event from its live state. */
export function explainEvent(approach: AnyApproach, event: TraceEvent, lang: LanguageId, input: unknown, events: readonly TraceEvent[]): Explanation {
  const def = approach.steps[event.stepId];
  if (!def) return { label: event.stepId, what: "No explanation is defined for this step.", why: "" };
  let what: string;
  try {
    what = def.explain(event, { lang, input, events });
  } catch (err) {
    console.error(err);
    what = "This step's explanation couldn't be generated.";
  }
  const note = def.langNotes?.[lang];
  return { label: def.label, what, why: def.why, ...(note ? { note } : {}) };
}

/** Static explanation for a line, used when it never runs for the current input. */
export function staticExplanation(approach: AnyApproach, stepIds: readonly string[], lang: LanguageId): Explanation {
  const def = approach.steps[stepIds[0] ?? ""];
  if (!def) return { label: "", what: "", why: "" };
  const note = def.langNotes?.[lang];
  return { label: def.label, what: "", why: def.why, ...(note ? { note } : {}) };
}
