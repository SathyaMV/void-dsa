import { parseSource } from "../../engine/source";
import { arr, finalStat, num, plural, result, stat } from "../kit";
import type { Approach, StepDef } from "../types";
import type { SortInput } from "../problems/sorting";
import { traceMergeSort } from "./trace";
import javascript from "./code/mergeSort.js?raw";
import java from "./code/MergeSort.java?raw";
import python from "./code/merge_sort.py?raw";

const seg = (e: Parameters<StepDef<SortInput>["explain"]>[0]) => `arr[${num(e, "lo")}..${num(e, "hi")}]`;

const steps: Record<string, StepDef<SortInput>> = {
  enter: { label: "Start merge sort", why: "Merge sort is divide and conquer: split the array in half, sort each half, then merge the two sorted halves.", explain: (e) => `Sort ${plural(arr(e, "arr").length, "number")}.` },
  start: { label: "Sort the whole range", why: "The helper sorts a range of indexes; we start with all of them.", explain: (e) => `Call sort(arr, 0, ${arr(e, "arr").length - 1}).` },
  "sort-enter": { label: "Sort a range", why: "Each call is responsible for one slice of the array.", explain: (e) => `This call sorts ${seg(e)} (${num(e, "hi") - num(e, "lo") + 1} element${num(e, "hi") === num(e, "lo") ? "" : "s"}). Call depth: ${stat(e, "Depth")}.` },
  base: { label: "Is it small enough?", why: "A range with 0 or 1 elements is already sorted. That's the base case that stops the recursion.", explain: (e) => (result(e) ? `lo (${num(e, "lo")}) ≥ hi (${num(e, "hi")}): one element, already sorted.` : `lo (${num(e, "lo")}) < hi (${num(e, "hi")}): more than one element, so split it.`) },
  "base-return": { label: "Return (already sorted)", why: "Nothing to do for a single element.", explain: (e) => `${seg(e)} is sorted. Return to the caller.` },
  mid: {
    label: "Find the split point",
    why: "Splitting in the middle makes the halves equal, which gives the O(log n) depth.",
    explain: (e) => `mid = (${num(e, "lo")} + ${num(e, "hi")}) / 2 = ${num(e, "mid")}. Left half arr[${num(e, "lo")}..${num(e, "mid")}], right half arr[${num(e, "mid") + 1}..${num(e, "hi")}].`,
    langNotes: { javascript: "`Math.floor` because `/` gives decimals in JavaScript.", java: "int division drops the decimal.", python: "`//` is floor division." },
  },
  "sort-left": { label: "Sort the left half", why: "Recursion: the same function sorts a smaller piece.", explain: (e) => `Call sort(arr, ${num(e, "lo")}, ${num(e, "mid")}). This call waits until it returns.` },
  "sort-right": { label: "Sort the right half", why: "With the left half sorted, sort the right half the same way.", explain: (e) => `Left half done. Call sort(arr, ${num(e, "mid") + 1}, ${num(e, "hi")}).` },
  "merge-call": { label: "Merge the halves", why: "Both halves are sorted now; merging combines them into one sorted range.", explain: (e) => `Both halves of ${seg(e)} are sorted. Merge them.` },
  "merge-enter": { label: "Start merging", why: "Merging walks through both sorted halves and repeatedly takes the smaller front element.", explain: (e) => `Merge arr[${num(e, "lo")}..${num(e, "mid")}] with arr[${num(e, "mid") + 1}..${num(e, "hi")}].` },
  "copy-left": { label: "Copy the left half", why: "We copy the halves out because we're about to overwrite arr[lo..hi]. This copy is why merge sort uses O(n) extra space.", explain: (e) => `left = [${arr(e, "left").join(", ")}].`, langNotes: { java: "`Arrays.copyOfRange(arr, from, to)` copies indexes from..to-1.", python: "Slicing `arr[a:b]` copies indexes a..b-1." } },
  "copy-right": { label: "Copy the right half", why: "Same for the right half.", explain: (e) => `right = [${arr(e, "right").join(", ")}].` },
  "init-ptrs": { label: "Set up three pointers", why: "i walks left, j walks right, k is where the next smallest value goes in arr.", explain: (e) => `i = 0, j = 0, k = ${num(e, "k")}.`, langNotes: { python: "`a, b, c = 1, 2, 3` assigns several variables at once." } },
  "merge-loop": { label: "Both halves still have values?", why: "While both halves have elements left, the next smallest must be one of their two front elements.", explain: (e) => (result(e) ? "Yes, compare their fronts." : "One half is used up. Copy whatever is left of the other.") },
  "merge-compare": {
    label: "Which front is smaller?",
    why: "Taking the smaller front each time produces sorted output. Using <= keeps equal values in their original order, which makes merge sort stable.",
    explain: (e) => {
      const l = arr(e, "left")[num(e, "i")];
      const r = arr(e, "right")[num(e, "j")];
      return result(e) ? `${l} ≤ ${r}: take ${l} from left.` : `${l} > ${r}: take ${r} from right.`;
    },
  },
  "take-left": { label: "Take from left", why: "Write the smaller value and advance in the left half.", explain: (e) => `arr[${num(e, "k")}] = ${arr(e, "arr")[num(e, "k")]}, then i = ${num(e, "i")}.` },
  "take-right": { label: "Take from right", why: "Write the smaller value and advance in the right half.", explain: (e) => `arr[${num(e, "k")}] = ${arr(e, "arr")[num(e, "k")]}, then j = ${num(e, "j")}.` },
  "inc-k": { label: "Next output slot", why: "k moves to the next position to fill.", explain: (e) => `k = ${num(e, "k")}.` },
  "rest-left": { label: "Anything left in left?", why: "Leftovers are already sorted and bigger than everything placed, so they're copied as-is.", explain: (e) => (result(e) ? `left still has ${arr(e, "left").length - num(e, "i")} value(s).` : "left is empty.") },
  "copy-rest-left": { label: "Copy a leftover", why: "Copy the rest of left in order.", explain: (e) => `arr[${num(e, "k") - 1}] = ${arr(e, "arr")[num(e, "k") - 1]}.` },
  "rest-right": { label: "Anything left in right?", why: "Same for the right half.", explain: (e) => (result(e) ? `right still has ${arr(e, "right").length - num(e, "j")} value(s).` : `right is empty. arr[${num(e, "lo")}..${num(e, "hi")}] is merged.`) },
  "copy-rest-right": { label: "Copy a leftover", why: "Copy the rest of right in order.", explain: (e) => `arr[${num(e, "k") - 1}] = ${arr(e, "arr")[num(e, "k") - 1]}.` },
  return: { label: "Return the sorted array", why: "The top-level range is merged, so the whole array is sorted.", explain: (e) => `Sorted with ${plural(stat(e, "Comparisons"), "comparison")}.` },
};

export const mergeSort: Approach<SortInput> = {
  id: "merge-sort",
  label: "Merge Sort",
  summary: "Split the array in half, sort each half recursively, then merge the two sorted halves.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: {
    best: "O(n log n)",
    average: "O(n log n)",
    worst: "O(n log n)",
    space: "O(n)",
    why: "Halving gives about log₂ n levels of recursion, and merging every level touches all n elements once, so the total is n × log n, whatever the input order. The temporary left/right copies need O(n) extra memory.",
  },
  complexityNote: (t) => {
    const n = (t.events[0]?.vars.arr?.value as number[] | undefined)?.length ?? 0;
    return `Your input: n = ${n}, about ${Math.ceil(Math.log2(Math.max(n, 2)))} levels of splitting. This run made ${finalStat("Comparisons").of(t)} comparisons.`;
  },
  metric: finalStat("Comparisons"),
  run: traceMergeSort,
};
