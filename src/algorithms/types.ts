import type { ParsedSource } from "../engine/source";
import type { LanguageId, Trace, TraceEvent } from "../engine/types";

export interface ExplainCtx<I> {
  readonly lang: LanguageId;
  readonly input: I;
  readonly events: readonly TraceEvent[];
}

/** Everything the app knows about one logical step (one marked line in each language). */
export interface StepDef<I> {
  /** Short title, e.g. "Find the middle". */
  readonly label: string;
  /** Why this line is needed. Static, beginner-friendly. */
  readonly why: string;
  /** What this line does RIGHT NOW, generated from the live event. Never hardcoded values. */
  readonly explain: (e: TraceEvent, ctx: ExplainCtx<I>) => string;
  /** Syntax notes that only apply to one language. */
  readonly langNotes?: Partial<Record<LanguageId, string>>;
}

export interface Complexity {
  readonly best: string;
  readonly average: string;
  readonly worst: string;
  readonly space: string;
  readonly why: string;
}

export interface Approach<I> {
  readonly id: string;
  readonly label: string;
  readonly summary: string;
  readonly sources: Readonly<Record<LanguageId, ParsedSource>>;
  readonly steps: Readonly<Record<string, StepDef<I>>>;
  readonly complexity: Complexity;
  /** What the complexity means for this specific run, computed from the trace. */
  readonly complexityNote?: (trace: Trace) => string | null;
  /** The "work" counted for the operations-vs-input-size chart. Defaults to steps executed. */
  readonly metric?: { readonly label: string; readonly of: (trace: Trace) => number };
  readonly run: (input: I) => Trace;
  /** Extra precondition for this approach (e.g. "array must be sorted"). Returns an error or null. */
  readonly precondition?: (input: I) => string | null;
  /** Optional one-click fix for a failed precondition. */
  readonly fix?: { readonly label: string; readonly apply: (input: I) => I };
}

export interface InputField {
  readonly key: string;
  readonly label: string;
  readonly placeholder: string;
  readonly hint?: string;
}

export type ParseResult<I> = { ok: true; input: I } | { ok: false; errors: Record<string, string> };

export interface InputSchema<I> {
  readonly fields: readonly InputField[];
  readonly toRaw: (input: I) => Record<string, string>;
  readonly parse: (raw: Record<string, string>) => ParseResult<I>;
  /** Random input of a given size. `rand` makes it reproducible. */
  readonly random: (size: number, rand?: () => number) => I;
  readonly sizeRange: readonly [number, number];
  /** What "size" means for this problem, e.g. "n" or "array length". */
  readonly sizeLabel?: string;
}

export interface Problem<I> {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly defaultInput: I;
  readonly input: InputSchema<I>;
  readonly approaches: readonly Approach<I>[];
  /** How the approaches differ, shown in the comparison card. */
  readonly comparison?: string;
}

// Problems are stored heterogeneously; the app treats inputs as opaque values it
// hands back to the same problem's functions.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyProblem = Problem<any>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyApproach = Approach<any>;
