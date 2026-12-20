import { parseSource } from "../../engine/source";
import { arr, finalStat, firstSince, forText, num, plural, result, stat } from "../kit";
import type { Approach, StepDef } from "../types";
import type { SortInput } from "../problems/sorting";
import { traceSelectionSort } from "./trace";
import javascript from "./code/selectionSort.js?raw";
import java from "./code/SelectionSort.java?raw";
import python from "./code/selection_sort.py?raw";

const steps: Record<string, StepDef<SortInput>> = {
  enter: {
    label: "Start sorting",
    why: "Selection sort builds the sorted part from the left: each pass selects the smallest remaining value and puts it next.",
    explain: (e) => `Sort ${plural(arr(e, "arr").length, "number")} in place.`,
  },
  "init-n": { label: "Remember the length", why: "We use n in both loop bounds.", explain: (e) => `n = ${num(e, "n")}.` },
  outer: {
    label: "Fill the next position",
    why: "Position i will receive the smallest value among indexes i..n-1. Everything left of i is already sorted.",
    explain: (e, { lang, events }) => forText(lang, { v: "i", value: num(e, "i"), first: firstSince(e, events, "init-n"), holds: result(e), cond: `${num(e, "i")} < n - 1`, range: "range(n - 1)" }),
  },
  "init-smallest": {
    label: "Assume arr[i] is the smallest",
    why: "We start by guessing the first unsorted element is the smallest, then look for anything smaller.",
    explain: (e) => `smallest = ${num(e, "smallest")} (value ${arr(e, "arr")[num(e, "smallest")]}).`,
  },
  inner: {
    label: "Scan the rest",
    why: "j looks at every element to the right of i to find the true smallest.",
    explain: (e, { lang, events }) => forText(lang, { v: "j", value: num(e, "j"), first: firstSince(e, events, "init-smallest"), holds: result(e), cond: `${num(e, "j")} < n`, range: "range(i + 1, n)" }),
  },
  compare: {
    label: "Smaller than the best so far?",
    why: "If arr[j] beats the current smallest, it becomes the new candidate.",
    explain: (e) => {
      const a = arr(e, "arr");
      const j = num(e, "j");
      const s = num(e, "smallest");
      return result(e) ? `Is ${a[j]} < ${a[s]}? Yes, a new smallest.` : `Is ${a[j]} < ${a[s]}? No, keep ${a[s]}.`;
    },
  },
  "new-smallest": { label: "Remember the new smallest", why: "We only store the index; the swap happens once, after the scan.", explain: (e) => `smallest = ${num(e, "smallest")} (value ${arr(e, "arr")[num(e, "smallest")]}).` },
  "check-swap": {
    label: "Does it need to move?",
    why: "If the smallest is already at position i, swapping would do nothing.",
    explain: (e) => (result(e) ? `The smallest (${arr(e, "arr")[num(e, "smallest")]}) is at index ${num(e, "smallest")}, not ${num(e, "i")}, so swap.` : `arr[${num(e, "i")}] is already the smallest. No swap needed.`),
  },
  swap: {
    label: "Put the smallest in place",
    why: "One swap per pass places the next value. Selection sort makes at most n - 1 swaps, which is useful when writes are expensive.",
    explain: (e) => `arr[${num(e, "i")}] is now ${arr(e, "arr")[num(e, "i")]}. Indexes 0..${num(e, "i")} are sorted.`,
    langNotes: { java: "Java swaps through a `temp` variable." },
  },
  return: { label: "Return the sorted array", why: "Every position has received its value.", explain: (e) => `Sorted with ${plural(stat(e, "Comparisons"), "comparison")} and ${plural(stat(e, "Swaps"), "swap")}.` },
};

export const selectionSort: Approach<SortInput> = {
  id: "selection-sort",
  label: "Selection Sort",
  summary: "Find the smallest remaining value and swap it into the next position; repeat.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: {
    best: "O(n²)",
    average: "O(n²)",
    worst: "O(n²)",
    space: "O(1)",
    why: "The scans compare (n - 1) + (n - 2) + … + 1 = n(n - 1)/2 pairs no matter what the input looks like, so even a sorted array costs O(n²). It never needs more than n - 1 swaps.",
  },
  complexityNote: (t) => {
    const n = (t.events[0]?.vars.arr?.value as number[] | undefined)?.length ?? 0;
    return `Your input: n = ${n}, so exactly n(n - 1)/2 = ${(n * (n - 1)) / 2} comparisons, every time.`;
  },
  metric: finalStat("Comparisons"),
  run: traceSelectionSort,
};
