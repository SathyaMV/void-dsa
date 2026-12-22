/**
 * Types for running code a learner has written or edited.
 *
 * Built-in approaches are traced by hand-written TypeScript (src/algorithms). Edited
 * code can't be, so it runs for real in a sandboxed worker: JavaScript directly,
 * Java through a built-in compiler, Python on CPython (Pyodide). Each runtime
 * records one RawStep per executed line, in the same shape for all three.
 */
import type { LanguageId } from "../engine/types";

/**
 * A snapshotted runtime value. Plain JSON for primitives; containers and objects
 * are tagged so the inspector can label them and the auto-visualizer can recognise
 * lists, trees and graphs. Objects carry an identity id; an object seen twice in
 * one snapshot is written once and referenced afterwards ({ $ref }).
 */
export type RValue =
  | number
  | string
  | boolean
  | null
  | { readonly $t: "char"; readonly v: string }
  | { readonly $t: "float"; readonly v: number }
  | { readonly $t: "list"; readonly id: number; readonly cls: string; readonly items: readonly RValue[] }
  | { readonly $t: "map"; readonly id: number; readonly cls: string; readonly entries: readonly (readonly [RValue, RValue])[] }
  | { readonly $t: "set"; readonly id: number; readonly cls: string; readonly items: readonly RValue[] }
  | { readonly $t: "obj"; readonly id: number; readonly cls: string; readonly fields: Readonly<Record<string, RValue>> }
  | { readonly $t: "ref"; readonly id: number; readonly cls: string }
  | { readonly $t: "fn"; readonly name: string }
  | { readonly $t: "other"; readonly text: string };

export interface RawVar {
  readonly name: string;
  readonly value: RValue;
  /** Declared or runtime type, as the language would write it ("int", "int[]", "list"...). */
  readonly type: string;
}

export interface RawFrame {
  readonly fn: string;
  readonly line: number;
  readonly vars: readonly RawVar[];
}

export interface RawStep {
  readonly line: number;
  /** "line": about to run this line. "return": the function on this line just returned. */
  readonly kind: "line" | "return";
  /** Innermost frame last. */
  readonly frames: readonly RawFrame[];
  /** Result of the condition on this line, when the runtime knows it (if/while/for). */
  readonly cond?: boolean;
  readonly returned?: RValue;
  /** Characters printed so far (index into stdout). */
  readonly out: number;
}

export type RunErrorKind = "syntax" | "compile" | "runtime" | "timeout" | "step-limit" | "entry" | "unsupported" | "internal";

export interface RunError {
  readonly kind: RunErrorKind;
  /** e.g. "ArrayIndexOutOfBoundsException", "IndexError", "TypeError". */
  readonly name: string;
  readonly message: string;
  readonly line?: number;
  readonly col?: number;
  /** A beginner-friendly hint about what usually causes this. */
  readonly hint?: string;
}

export interface RunRequest {
  readonly lang: LanguageId;
  readonly code: string;
  /** Approach whose call harness builds the arguments from the input. */
  readonly entryId: string;
  readonly input: unknown;
  /** false = just compute the result (used for tests): much faster. */
  readonly trace: boolean;
  readonly maxSteps?: number;
}

export interface RunResult {
  readonly ok: boolean;
  /** The harness-normalised result, comparable with the reference trace's result. */
  readonly result?: unknown;
  readonly steps: readonly RawStep[];
  readonly stdout: string;
  readonly error?: RunError;
  readonly ms: number;
}

export const MAX_STEPS = 5000;
export const RUN_TIMEOUT_MS = 6000;

export class StepLimitError extends Error {
  constructor(public readonly limit: number) {
    super(`Stopped after ${limit.toLocaleString("en-US")} steps.`);
  }
}
