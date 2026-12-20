import { parseSource } from "../../engine/source";
import { arr, finalStat, firstSince, forText, num, plural, result, stat } from "../kit";
import type { Approach, StepDef } from "../types";
import type { SortInput } from "../problems/sorting";
import { traceInsertionSort } from "./trace";
import javascript from "./code/insertionSort.js?raw";
import java from "./code/InsertionSort.java?raw";
import python from "./code/insertion_sort.py?raw";

const steps: Record<string, StepDef<SortInput>> = {
  enter: {
    label: "Start sorting",
    why: "Insertion sort grows a sorted part on the left, inserting one new value into it at a time, like sorting playing cards in your hand.",
    explain: (e) => `Sort ${plural(arr(e, "arr").length, "number")}. arr[0] on its own counts as sorted.`,
  },
  outer: {
    label: "Pick the next value",
    why: "i points at the first value that isn't in the sorted part yet.",
    explain: (e, { lang, events }) => forText(lang, { v: "i", value: num(e, "i"), first: firstSince(e, events, "enter"), holds: result(e), cond: `${num(e, "i")} < arr.length`, range: "range(1, len(arr))" }),
  },
  "take-key": {
    label: "Lift out the key",
    why: "We copy the value out, so its slot can be overwritten while bigger values shift right.",
    explain: (e) => `key = arr[${num(e, "i")}] = ${num(e, "key")}.`,
  },
  "init-j": { label: "Start at the sorted part's end", why: "j walks left through the sorted part looking for where key belongs.", explain: (e) => `j = i - 1 = ${num(e, "j")}.` },
  check: {
    label: "Should arr[j] move right?",
    why: "Values bigger than key must move one place right to make room. Stop at the left edge (j < 0) or at a value that's not bigger.",
    explain: (e) => {
      const j = num(e, "j");
      const k = num(e, "key");
      if (j < 0) return `j is ${j}: we've passed the left edge, so key goes at the very start.`;
      const x = arr(e, "arr")[j];
      return result(e) ? `Is ${x} > ${k}? Yes, shift it right.` : `Is ${x} > ${k}? No, so key belongs just after index ${j}.`;
    },
    langNotes: { python: "`and` is Python's `&&`. Like `&&`, it stops early: when j < 0, `arr[j]` is never read." },
  },
  shift: { label: "Shift right", why: "Moving the bigger value right opens a gap for key. (The array briefly shows the value twice; that's expected.)", explain: (e) => `arr[${num(e, "j") + 1}] = ${arr(e, "arr")[num(e, "j") + 1]}.` },
  "dec-j": { label: "Look one step left", why: "Continue checking the next value in the sorted part.", explain: (e) => `j = ${num(e, "j")}.`, langNotes: { python: "Python has no `--`; use `j -= 1`." } },
  insert: {
    label: "Drop key into the gap",
    why: "The gap at j + 1 is exactly where key belongs. The sorted part is now one longer.",
    explain: (e) => `arr[${num(e, "j") + 1}] = ${num(e, "key")}. Indexes 0..${num(e, "i")} are sorted.`,
  },
  return: { label: "Return the sorted array", why: "Every value has been inserted.", explain: (e) => `Done after ${plural(stat(e, "Comparisons"), "comparison")} and ${plural(stat(e, "Shifts"), "shift")}.` },
};

export const insertionSort: Approach<SortInput> = {
  id: "insertion-sort",
  label: "Insertion Sort",
  summary: "Take each value and slide it left into its place within the already-sorted part.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: {
    best: "O(n)",
    average: "O(n²)",
    worst: "O(n²)",
    space: "O(1)",
    why: "Each value may shift past every value before it: 1 + 2 + … + (n - 1) ≈ n²/2 in the worst case (reverse order). On an already sorted array each check fails immediately, so it's O(n). That makes it great for nearly sorted data.",
  },
  metric: finalStat("Comparisons"),
  run: traceInsertionSort,
};
