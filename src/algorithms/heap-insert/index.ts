import { parseSource } from "../../engine/source";
import { arr, finalStat, forEachText, list, num, result } from "../kit";
import type { Approach, StepDef } from "../types";
import type { HeapInput } from "../problems/trees";
import { traceHeapInsert } from "./trace";
import javascript from "./code/buildHeap.js?raw";
import java from "./code/BuildHeap.java?raw";
import python from "./code/build_heap.py?raw";

const steps: Record<string, StepDef<HeapInput>> = {
  enter: { label: "Build a min-heap", why: "A min-heap keeps every parent ≤ its children, so the smallest value is always at index 0. It's stored in a plain array: the children of index i are at 2i + 1 and 2i + 2.", explain: (e) => `Insert ${list(arr(e, "values"))} one at a time.` },
  init: { label: "Empty heap", why: "An empty array is a valid (empty) heap.", explain: () => "heap = []." },
  loop: { label: "Next value", why: "Each insert keeps the heap property intact.", explain: (e) => forEachText({ v: "x", value: e.vars.x?.value, holds: result(e), source: "values" }) },
  push: { label: "Add at the end", why: "Appending keeps the tree complete (filled level by level), but may break parent ≤ child.", explain: (e) => `heap = ${list(arr(e, "heap"))}.`, langNotes: { java: "`ArrayList.add` appends.", python: "`append` appends." } },
  "init-i": { label: "Track the new value", why: "i follows the new value as it moves up.", explain: (e) => `i = ${num(e, "i")}.` },
  "up-loop": { label: "Not at the root yet?", why: "The root has no parent to compare with.", explain: (e) => (result(e) ? `i = ${num(e, "i")} > 0.` : "i is 0: the value reached the root.") },
  parent: { label: "Find the parent", why: "In the array layout, the parent of index i is at (i - 1) / 2, rounded down.", explain: (e) => `parent = (${num(e, "i")} - 1) / 2 = ${num(e, "parent")}.`, langNotes: { javascript: "`Math.floor` rounds down.", python: "`//` divides and rounds down." } },
  "check-order": { label: "Is the parent small enough?", why: "If the parent is ≤ the new value, the heap property holds and we can stop.", explain: (e) => { const h = arr(e, "heap"); return `${h[num(e, "parent")]} ${result(e) ? "≤" : ">"} ${h[num(e, "i")]}.`; } },
  stop: { label: "In place", why: "`break` ends the sift-up.", explain: () => "The value is in its place." },
  swap: { label: "Swap with the parent", why: "The smaller value moves up one level (\"sift up\").", explain: (e) => `heap = ${list(arr(e, "heap"))}.`, langNotes: { java: "`Collections.swap(list, a, b)` swaps two list items." } },
  "move-up": { label: "Follow it up", why: "Keep checking at the new position.", explain: (e) => `i = ${num(e, "i")}.` },
  return: { label: "Return the heap", why: "Every value has been inserted. The smallest is at heap[0].", explain: (e) => `${list(arr(e, "heap"))}: the minimum is ${arr(e, "heap")[0]}.` },
};

export const heapInsert: Approach<HeapInput> = {
  id: "insert",
  label: "Insert (sift up)",
  summary: "Append each value at the end, then swap it upward while it's smaller than its parent.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(1) per insert", average: "O(1) per insert", worst: "O(log n) per insert", space: "O(n)", why: "A heap of n items is about log₂ n levels tall, so a value can move up at most that many times. On random data most inserts barely move. Building by n inserts is O(n log n) worst case." },
  metric: finalStat("Comparisons"),
  run: traceHeapInsert,
};
