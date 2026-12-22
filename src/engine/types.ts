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
export type TypeKind =
  | "int"
  | "int[]"
  | "int[][]"
  | "bool"
  | "string"
  | "char"
  | "string[]"
  | "int|null"
  | "map<int,int>"
  | "map<string,int>"
  | "map<int,int[]>"
  | "set<int>"
  | "stack<int>"
  | "stack<char>"
  | "queue<int>"
  | "map<char,char>"
  | "list<int>"
  | "list<int[]>"
  | "node"
  | "tree"
  | "trie"
  | "entry"
  | "buckets"
  /** A value captured from running the learner's own code (tagged RValue); see VarEntry.typeLabel. */
  | "dynamic";

export interface VarEntry {
  readonly value: Value;
  readonly kind: TypeKind;
  /**
   * The variable was declared inside a block (e.g. a loop body) that has ended.
   * In JavaScript and Java it is out of scope now; in Python it still exists.
   */
  readonly blockEnded?: boolean;
  /** The value differs in some languages (e.g. Python's for-loop variable keeps its last value). */
  readonly alt?: Readonly<Partial<Record<LanguageId, Value>>>;
  /** The variable doesn't exist in these languages at this step (e.g. a Python loop that never ran). */
  readonly absentIn?: readonly LanguageId[];
  /** Type as the running language reported it (for "dynamic" values). */
  readonly typeLabel?: string;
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

export type CellTone =
  | "default"
  | "active"
  | "compare"
  | "found"
  | "eliminated"
  | "sorted"
  | "swap"
  | "visited"
  | "queued"
  | "pivot"
  | "new"
  | "removed"
  | "memo"
  | "muted";

export interface Pointer {
  readonly name: string;
  readonly index: number;
}

/** A pointer to a node (linked list / tree / graph); null target = points to null. */
export interface NodePointer {
  readonly name: string;
  readonly target: string | null;
}

export interface ArrayStructure {
  readonly kind: "array";
  readonly id: string;
  readonly label: string;
  readonly values: readonly Value[];
  /** Stable identity per slot so swapped elements visibly move. Defaults to the index. */
  readonly ids?: readonly (string | number)[];
  readonly pointers: readonly Pointer[];
  readonly tones: Readonly<Record<number, CellTone>>;
  /** Inclusive index range that is still "in play" (search space, window...). */
  readonly range?: readonly [number, number];
  readonly rangeLabel?: string;
  /** "bars" draws each value as a bar (sorting). */
  readonly display?: "cells" | "bars";
  /** Custom labels under each cell instead of the index (e.g. "a"..."z", amounts). */
  readonly indexLabels?: readonly string[];
  /** Shown when the array is empty. */
  readonly emptyText?: string;
}

export interface LinkedListStructure {
  readonly kind: "linkedList";
  readonly id: string;
  readonly label: string;
  readonly nodes: readonly { readonly id: string; readonly value: Value; readonly next: string | null }[];
  /** Left-to-right layout order of node ids. */
  readonly order: readonly string[];
  readonly pointers: readonly NodePointer[];
  readonly tones: Readonly<Record<string, CellTone>>;
  /** Tone for the arrow leaving a node. */
  readonly edgeTones?: Readonly<Record<string, CellTone>>;
}

export interface StackStructure {
  readonly kind: "stack";
  readonly id: string;
  readonly label: string;
  /** Bottom to top. */
  readonly items: readonly { readonly id: string; readonly value: Value }[];
  readonly tones: Readonly<Record<string, CellTone>>;
}

export interface QueueStructure {
  readonly kind: "queue";
  readonly id: string;
  readonly label: string;
  /** Front to rear. */
  readonly items: readonly { readonly id: string; readonly value: Value }[];
  readonly tones: Readonly<Record<string, CellTone>>;
}

export interface HashMapStructure {
  readonly kind: "hashMap";
  readonly id: string;
  readonly label: string;
  /** "buckets" shows the internal bucket array; "table" shows plain key → value rows. */
  readonly mode: "buckets" | "table";
  readonly buckets?: readonly (readonly { readonly key: Value; readonly value: Value }[])[];
  readonly entries?: readonly { readonly key: Value; readonly value: Value }[];
  /** Tones keyed by String(key). */
  readonly tones: Readonly<Record<string, CellTone>>;
  readonly activeBucket?: number;
  /** e.g. "hash("cat") = 312 % 5 = 2". */
  readonly note?: string;
  /** Sets have keys only. */
  readonly keysOnly?: boolean;
}

export interface TreeNode {
  readonly id: string;
  readonly label: string;
  /** Binary trees use [left, right] with nulls; n-ary trees list children. */
  readonly children: readonly (string | null)[];
  /** Small text under the node (e.g. a return value, "end"). */
  readonly sub?: string;
  /** Text on the edge from the parent (trie letters). */
  readonly edge?: string;
}

export interface TreeStructure {
  readonly kind: "tree";
  readonly id: string;
  readonly label: string;
  readonly layout: "binary" | "nary";
  readonly root: string | null;
  readonly nodes: readonly TreeNode[];
  readonly tones: Readonly<Record<string, CellTone>>;
  readonly pointers: readonly NodePointer[];
  readonly emptyText?: string;
}

export interface GraphStructure {
  readonly kind: "graph";
  readonly id: string;
  readonly label: string;
  readonly directed: boolean;
  /** Positions are normalised to 0..1. */
  readonly nodes: readonly { readonly id: string; readonly label: string; readonly x: number; readonly y: number }[];
  readonly edges: readonly { readonly from: string; readonly to: string }[];
  readonly tones: Readonly<Record<string, CellTone>>;
  /** Keyed by "from->to". */
  readonly edgeTones: Readonly<Record<string, CellTone>>;
  readonly pointers: readonly NodePointer[];
}

export type Structure =
  | ArrayStructure
  | LinkedListStructure
  | StackStructure
  | QueueStructure
  | HashMapStructure
  | TreeStructure
  | GraphStructure;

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
      readonly op: "<" | "<=" | "==" | "!=" | ">" | ">=";
      readonly right: Value;
      readonly result: boolean;
      /** What each side is, e.g. "arr[4]" and "target". */
      readonly leftLabel?: string;
      readonly rightLabel?: string;
    }
  | { readonly type: "check"; readonly text: string; readonly result: boolean }
  | { readonly type: "read"; readonly target: string; readonly index: number }
  | { readonly type: "swap"; readonly i: number; readonly j: number }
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
   * Visual element ids this step touches, e.g. "arr[3]", "pointer:mid", "node:n2".
   * Hovering or selecting the line highlights them in the visualizer.
   */
  readonly focus: readonly string[];
}

export interface Trace {
  readonly events: readonly TraceEvent[];
  readonly result: Value;
}
