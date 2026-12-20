import { parseSource } from "../../engine/source";
import { arr, finalStat, firstSince, forText, num, plural, result, stat } from "../kit";
import type { Approach, StepDef } from "../types";
import type { SortInput } from "../problems/sorting";
import { traceBubbleSort } from "./trace";
import javascript from "./code/bubbleSort.js?raw";
import java from "./code/BubbleSort.java?raw";
import python from "./code/bubble_sort.py?raw";

const steps: Record<string, StepDef<SortInput>> = {
  enter: {
    label: "Start sorting",
    why: "Bubble sort repeatedly swaps neighbours that are in the wrong order, so big values \"bubble\" to the end.",
    explain: (e) => `Sort ${plural(arr(e, "arr").length, "number")} from smallest to largest, in place.`,
  },
  "init-n": {
    label: "Remember the length",
    why: "Storing the length avoids recomputing it and makes the loop bounds easier to read.",
    explain: (e) => `n = ${num(e, "n")}.`,
  },
  outer: {
    label: "Start a pass",
    why: "Each pass moves the largest remaining value to the end. After n - 1 passes everything is in place.",
    explain: (e, { lang, events }) =>
      forText(lang, { v: "i", value: num(e, "i"), first: firstSince(e, events, "init-n"), holds: result(e), cond: `${num(e, "i")} < n - 1`, range: `range(n - 1)` }),
  },
  "reset-swapped": {
    label: "No swaps yet this pass",
    why: "If a whole pass makes no swaps, the array is already sorted and we can stop early.",
    explain: () => "swapped = false. We'll set it to true if this pass swaps anything.",
    langNotes: { python: "Python writes booleans as `True` / `False` with capital letters." },
  },
  inner: {
    label: "Move to the next pair",
    why: "j walks along the unsorted part, comparing arr[j] with its right neighbour. The last i values are already sorted, so we stop before them.",
    explain: (e, { lang, events }) =>
      forText(lang, { v: "j", value: num(e, "j"), first: firstSince(e, events, "reset-swapped"), holds: result(e), cond: `${num(e, "j")} < n - 1 - ${num(e, "i")}`, range: `range(n - 1 - i)` }),
  },
  compare: {
    label: "Compare neighbours",
    why: "Two neighbours are in the wrong order if the left one is bigger.",
    explain: (e) => {
      const j = num(e, "j");
      const a = arr(e, "arr");
      return result(e) ? `Is ${a[j]} > ${a[j + 1]}? Yes, they're out of order, so swap them.` : `Is ${a[j]} > ${a[j + 1]}? No, this pair is already in order.`;
    },
  },
  swap: {
    label: "Swap them",
    why: "Swapping puts the smaller value on the left, pushing the bigger one one step further right.",
    explain: (e) => {
      const j = num(e, "j");
      const a = arr(e, "arr");
      return `Now arr[${j}] = ${a[j]} and arr[${j + 1}] = ${a[j + 1]}. That's ${plural(stat(e, "Swaps"), "swap")} so far.`;
    },
    langNotes: {
      javascript: "Destructuring `[a, b] = [b, a]` swaps two values in one line.",
      java: "Java has no one-line swap, so we keep one value in `temp` while we overwrite it.",
      python: "`a, b = b, a` swaps in one line: Python builds the right side first, then assigns.",
    },
  },
  "mark-swapped": {
    label: "Note that we swapped",
    why: "Recording the swap means this pass wasn't free, so the array might not be sorted yet.",
    explain: () => "swapped = true.",
  },
  "check-swapped": {
    label: "Was the pass swap-free?",
    why: "No swaps means every neighbour pair is in order, which means the whole array is sorted.",
    explain: (e) => (result(e) ? "No swaps this pass, so the array is sorted. We can stop early." : `This pass swapped something, so we need another pass. The last ${num(e, "i") + 1} value(s) are now in their final places.`),
  },
  "early-exit": {
    label: "Stop early",
    why: "`break` leaves the outer loop immediately. This is what makes the best case O(n) for an already sorted array.",
    explain: () => "Break out of the outer loop.",
  },
  return: {
    label: "Return the sorted array",
    why: "The array was sorted in place; we return it for convenience.",
    explain: (e) => `Sorted: [${arr(e, "arr").join(", ")}] using ${plural(stat(e, "Comparisons"), "comparison")} and ${plural(stat(e, "Swaps"), "swap")}.`,
  },
};

export const bubbleSort: Approach<SortInput> = {
  id: "bubble-sort",
  label: "Bubble Sort",
  summary: "Repeatedly swap neighbouring elements that are out of order; each pass moves the largest remaining value to the end.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: {
    best: "O(n)",
    average: "O(n²)",
    worst: "O(n²)",
    space: "O(1)",
    why: "Pass 1 compares n - 1 pairs, pass 2 compares n - 2, … so the total is about n²/2 comparisons. If the array is already sorted the first pass makes no swaps and we stop after n - 1 comparisons. Sorting happens in place.",
  },
  complexityNote: (t) => {
    const n = (t.events[0]?.vars.arr?.value as number[] | undefined)?.length ?? 0;
    const c = finalStat("Comparisons").of(t);
    return `Your input: n = ${n}. Worst case n(n - 1)/2 = ${(n * (n - 1)) / 2} comparisons; this run used ${c}.`;
  },
  metric: finalStat("Comparisons"),
  run: traceBubbleSort,
};
