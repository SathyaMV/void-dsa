import { parseSource } from "../../engine/source";
import { arr, finalStat, list, num, result } from "../kit";
import type { Approach, StepDef } from "../types";
import type { HeapInput } from "../problems/trees";
import { buildMinHeap } from "../heap";
import { traceHeapExtract } from "./trace";
import javascript from "./code/extractAll.js?raw";
import java from "./code/ExtractAll.java?raw";
import python from "./code/extract_all.py?raw";

const steps: Record<string, StepDef<HeapInput>> = {
  enter: { label: "Extract everything", why: "Repeatedly removing the minimum from a min-heap returns the values in sorted order. That's heap sort.", explain: (e) => `Start with heap ${list(arr(e, "heap"))} (built from your values).` },
  "init-out": { label: "Collect results", why: "Values come out smallest first.", explain: () => "out = []." },
  loop: { label: "Heap not empty?", why: "Keep extracting until nothing is left.", explain: (e) => (result(e) ? `${arr(e, "heap").length} value(s) left.` : "The heap is empty.") },
  "take-min": { label: "Take the minimum", why: "The root heap[0] is always the smallest.", explain: (e) => `out = ${list(arr(e, "out"))}.` },
  "pop-last": { label: "Remove the last element", why: "Removing from the end is O(1) and keeps the tree complete. That value will fill the hole at the root.", explain: (e) => `last = ${num(e, "last")}.`, langNotes: { java: "`remove(int index)` removes by position and returns the value." } },
  "check-empty": { label: "Anything left?", why: "If that was the only value, we're done with this round.", explain: (e) => (result(e) ? "Yes, refill the root." : "No.") },
  "move-last": { label: "Move it to the root", why: "The root is now probably too big, so it must sift down.", explain: (e) => `heap[0] = ${num(e, "last")}.` },
  "init-i": { label: "Start at the root", why: "i follows the moved value down.", explain: () => "i = 0." },
  "down-loop": { label: "Has a child?", why: "A node with no children can't move down further.", explain: (e) => (result(e) ? `Index ${num(e, "i")} has a left child at ${2 * num(e, "i") + 1}.` : `Index ${num(e, "i")} is a leaf.`) },
  children: { label: "Find the children", why: "Children of i are at 2i + 1 and 2i + 2.", explain: (e) => `l = ${num(e, "l")}, r = ${num(e, "r")}.` },
  "init-smallest": { label: "Assume i is smallest", why: "Compare i with its children to find the smallest of the three.", explain: (e) => `smallest = ${num(e, "smallest")}.` },
  "check-left": { label: "Left child smaller?", why: "The smallest of the three must go on top.", explain: (e) => (result(e) ? "Yes." : "No.") },
  "pick-left": { label: "Left is smallest so far", why: "Remember it.", explain: (e) => `smallest = ${num(e, "smallest")}.` },
  "check-right": { label: "Right child smaller?", why: "The right child might not exist, so check the index first.", explain: (e) => (result(e) ? "Yes." : num(e, "r") >= arr(e, "heap").length ? "There's no right child." : "No.") },
  "pick-right": { label: "Right is smallest", why: "Remember it.", explain: (e) => `smallest = ${num(e, "smallest")}.` },
  "check-done": { label: "Already in place?", why: "If i holds the smallest of the three, the heap property is restored.", explain: (e) => (result(e) ? "Yes." : `No, swap with index ${num(e, "smallest")}.`) },
  stop: { label: "Stop sifting", why: "`break` ends the sift-down.", explain: () => "Done for this extraction." },
  swap: { label: "Swap down", why: "The smaller child moves up; the big value moves down a level.", explain: (e) => `heap = ${list(arr(e, "heap"))}.` },
  "move-down": { label: "Follow it down", why: "Continue from the child's position.", explain: (e) => `i = ${num(e, "i")}.` },
  return: { label: "Return sorted values", why: "Each extraction removed the current minimum.", explain: (e) => `${list(arr(e, "out"))}.` },
};

export const heapExtract: Approach<HeapInput> = {
  id: "extract",
  label: "Extract Min (sift down)",
  summary: "Remove the root, move the last element to the top, then swap it down below its smaller child until the heap is valid again.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(log n) per extract", average: "O(log n) per extract", worst: "O(log n) per extract", space: "O(1) extra", why: "The moved value sinks at most log₂ n levels, with two comparisons per level. Extracting all n values sorts them in O(n log n)." },
  metric: finalStat("Comparisons"),
  run: traceHeapExtract,
  precondition: (i) => (buildMinHeap(i.values).length ? null : "Give at least one value."),
};
