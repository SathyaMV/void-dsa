/**
 * Core types shared by the trace engine, algorithms, visualizers and UI.
 *
 * The one rule of this codebase: every panel (code editor, explanation, variable
 * inspector, visualizer) renders from the SAME TraceEvent at the current cursor.
 * Nothing animates on its own clock.
 */

export type LanguageId = "javascript" | "java" | "python";

export const LANGUAGES: readonly { id: LanguageId; label: string }[] = [
  { id: "javascript", label: "JavaScript" },
  { id: "java", label: "Java" },
  { id: "python", label: "Python 3" },
];

/** JSON-like values that can be snapshotted, diffed and displayed. */
export type Value = number | string | boolean | null | readonly Value[] | { readonly [k: string]: Value };

/** Language-neutral type of a variable; mapped to a per-language label for display. */
export type TypeKind = "int" | "int[]" | "bool" | "string" | "int|null" | "map<int,int>";

export interface VarEntry {
  readonly value: Value;
  readonly kind: TypeKind;
  /**
   * The variable was declared inside a block (e.g. a loop body) that has ended.
   * In JavaScript and Java it is out of scope now; in Python it still exists.
   */
  readonly blockEnded?: boolean;
}

export type VarMap = Readonly<Record<string, VarEntry>>;

export interface VarChange {
  readonly name: string;
  /** undefined when the variable was just created. */
  readonly from: Value | undefined;
  readonly to: Value | undefined;
}

export interface Frame {
  readonly fn: string;
  readonly args: Readonly<Record<string, Value>>;
}

// ---------------------------------------------------------------------------
// Visualization state. Visualizers are pure functions of this state, so stepping
// backwards is just rendering an earlier event.
// ---------------------------------------------------------------------------

export type CellTone = "default" | "active" | "compare" | "found" | "eliminated" | "sorted" | "swap";

export interface Pointer {
  readonly name: string;
  readonly index: number;
}

export interface ArrayStructure {
  readonly kind: "array";
  readonly id: string;
  readonly label: string;
  readonly values: readonly Value[];
  readonly pointers: readonly Pointer[];
  readonly tones: Readonly<Record<number, CellTone>>;
  /** Inclusive index range that is still "in play" (search space, unsorted part, window...). */
  readonly range?: readonly [number, number];
  readonly rangeLabel?: string;
}

/** Union grows as visualizers are added (linked list, stack, queue, tree, graph...). */
export type Structure = ArrayStructure;

export interface Badge {
  readonly label: string;
  readonly value: Value;
  readonly tone?: "accent" | "success" | "danger" | "muted";
}

export interface Stat {
  readonly label: string;
  readonly value: number | string;
}

export interface VizFrame {
  readonly structures: readonly Structure[];
  readonly badges: readonly Badge[];
  readonly stats: readonly Stat[];
}

/** What the step DID, for explanations, counters and emphasis animations. */
export type Op =
  | { readonly type: "call"; readonly fn: string }
  | { readonly type: "assign"; readonly name: string }
  | {
      readonly type: "compare";
      readonly left: Value;
      readonly op: "<" | "<=" | "==" | ">" | ">=";
      readonly right: Value;
      readonly result: boolean;
      /** What each side is, e.g. "arr[4]" and "target". */
      readonly leftLabel?: string;
      readonly rightLabel?: string;
    }
  | { readonly type: "read"; readonly target: string; readonly index: number }
  | { readonly type: "return"; readonly value: Value };

export interface TraceEvent {
  readonly index: number;
  /** Logical step id. Identical across languages; each language maps it to a line. */
  readonly stepId: string;
  readonly vars: VarMap;
  readonly changed: readonly VarChange[];
  readonly callStack: readonly Frame[];
  readonly viz: VizFrame;
  readonly ops: readonly Op[];
  /**
   * Visual element ids this step touches, e.g. "arr[3]", "pointer:mid".
   * Hovering or selecting the line highlights them in the visualizer.
   */
  readonly focus: readonly string[];
}

export interface Trace {
  readonly events: readonly TraceEvent[];
  readonly result: Value;
}
