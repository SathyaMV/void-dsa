import { parseSource } from "../../engine/source";
import { arr, finalStat, firstSince, forText, num, plural, result, stat } from "../kit";
import type { Approach, StepDef } from "../types";
import type { SortInput } from "../problems/sorting";
import { traceQuickSort } from "./trace";
import javascript from "./code/quickSort.js?raw";
import java from "./code/QuickSort.java?raw";
import python from "./code/quick_sort.py?raw";

const steps: Record<string, StepDef<SortInput>> = {
  enter: { label: "Start quick sort", why: "Quick sort picks a pivot, moves smaller values before it and bigger ones after it, then sorts both sides the same way.", explain: (e) => `Sort ${plural(arr(e, "arr").length, "number")} in place.` },
  start: { label: "Sort the whole range", why: "The helper sorts arr[lo..hi]; start with everything.", explain: (e) => `Call sort(arr, 0, ${arr(e, "arr").length - 1}).` },
  "sort-enter": { label: "Sort a range", why: "Each call handles one slice.", explain: (e) => `Sort arr[${num(e, "lo")}..${num(e, "hi")}]. Depth ${stat(e, "Depth")}.` },
  base: { label: "Anything to sort?", why: "Zero or one element is already sorted. This base case ends the recursion.", explain: (e) => (result(e) ? `lo (${num(e, "lo")}) ≥ hi (${num(e, "hi")}): nothing to do.` : `${num(e, "hi") - num(e, "lo") + 1} elements: partition them.`) },
  "base-return": { label: "Return", why: "Nothing left to sort in this range.", explain: () => "Return to the caller." },
  "partition-call": { label: "Partition around a pivot", why: "After partitioning, the pivot sits at its final sorted position p.", explain: (e) => `Call partition(arr, ${num(e, "lo")}, ${num(e, "hi")}); it returns the pivot's final index.` },
  "sort-left": { label: "Sort values left of the pivot", why: "Everything left of p is smaller than the pivot, but not yet in order.", explain: (e) => `The pivot landed at p = ${num(e, "p")}. Sort arr[${num(e, "lo")}..${num(e, "p") - 1}].` },
  "sort-right": { label: "Sort values right of the pivot", why: "Everything right of p is at least the pivot.", explain: (e) => `Now sort arr[${num(e, "p") + 1}..${num(e, "hi")}].` },
  "part-enter": { label: "Start partitioning", why: "Lomuto partition: one pass that groups values smaller than the pivot at the front.", explain: (e) => `Partition arr[${num(e, "lo")}..${num(e, "hi")}].` },
  "pick-pivot": { label: "Choose the pivot", why: "We use the last element. (A bad pivot every time, like on sorted input, causes the O(n²) worst case.)", explain: (e) => `pivot = arr[${num(e, "hi")}] = ${num(e, "pivot")}.` },
  "init-i": { label: "Boundary for small values", why: "Everything before i is smaller than the pivot. It starts empty.", explain: (e) => `i = ${num(e, "i")}.` },
  loop: {
    label: "Next element",
    why: "j scans every element before the pivot.",
    explain: (e, { lang, events }) => forText(lang, { v: "j", value: num(e, "j"), first: firstSince(e, events, "init-i"), holds: result(e), cond: `${num(e, "j")} < ${num(e, "hi")}`, range: "range(lo, hi)" }),
  },
  compare: { label: "Smaller than the pivot?", why: "Small values must move into the front group.", explain: (e) => { const x = arr(e, "arr")[num(e, "j")]; return result(e) ? `${x} < ${num(e, "pivot")}: move it into the small group.` : `${x} ≥ ${num(e, "pivot")}: leave it.`; } },
  swap: { label: "Move into the small group", why: "Swapping with arr[i] puts the small value at the end of the small group.", explain: (e) => `Swapped arr[${num(e, "i")}] and arr[${num(e, "j")}].`, langNotes: { java: "Java swaps through `temp`." } },
  "inc-i": { label: "Grow the small group", why: "The small group is one longer.", explain: (e) => `i = ${num(e, "i")}.` },
  "place-pivot": { label: "Put the pivot in place", why: "The pivot belongs right after the small group: that's its final sorted position.", explain: (e) => `arr[${num(e, "i")}] = ${num(e, "pivot")}. Smaller values are on its left, larger on its right.` },
  "part-return": { label: "Return the pivot's index", why: "The caller needs p to know which two ranges are left to sort.", explain: (e) => `Return ${num(e, "i")}.` },
  return: { label: "Return the sorted array", why: "Every pivot is in place, so the array is sorted.", explain: (e) => `Sorted with ${plural(stat(e, "Comparisons"), "comparison")} and ${plural(stat(e, "Swaps"), "swap")}.` },
};

export const quickSort: Approach<SortInput> = {
  id: "quick-sort",
  label: "Quick Sort",
  summary: "Partition around a pivot so smaller values come first, then sort each side recursively.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: {
    best: "O(n log n)",
    average: "O(n log n)",
    worst: "O(n²)",
    space: "O(log n)",
    why: "A good pivot splits the range in half, giving log n levels with n work each. If the pivot is always the smallest or largest (already-sorted input with a last-element pivot), each level only removes one element: n + (n - 1) + … ≈ n²/2. It sorts in place; the recursion stack is O(log n) deep on average.",
  },
  metric: finalStat("Comparisons"),
  run: traceQuickSort,
};
