import { parseSource } from "../../engine/source";
import { arr, finalStat, num, plural, result, stat } from "../kit";
import type { Approach, StepDef } from "../types";
import { isSortedAscending } from "../problems/searching";
import type { PairInput } from "../problems/arrays";
import { tracePairSum } from "./trace";
import javascript from "./code/pairSum.js?raw";
import java from "./code/PairSum.java?raw";
import python from "./code/pair_sum.py?raw";

const steps: Record<string, StepDef<PairInput>> = {
  enter: { label: "Start", why: "In a sorted array, two pointers from both ends can find a pair in one pass: moving a pointer always moves the sum in a known direction.", explain: (e) => `Find a pair in sorted [${arr(e, "arr").join(", ")}] adding to ${num(e, "target")}.` },
  "init-left": { label: "Left pointer at the smallest", why: "arr[left] is the smallest value still in play.", explain: () => "left = 0." },
  "init-right": { label: "Right pointer at the largest", why: "arr[right] is the largest value still in play.", explain: (e) => `right = ${num(e, "right")}.` },
  loop: { label: "Pointers haven't met?", why: "Each pair needs two different positions; when the pointers meet, every possible pair has been ruled out.", explain: (e) => (result(e) ? `left (${num(e, "left")}) < right (${num(e, "right")}), keep going.` : `left (${num(e, "left")}) has reached right (${num(e, "right")}): no pair exists.`) },
  total: { label: "Add the two ends", why: "The current candidate pair is (arr[left], arr[right]).", explain: (e) => { const a = arr(e, "arr"); return `total = ${a[num(e, "left")]} + ${a[num(e, "right")]} = ${num(e, "total")}.`; } },
  "check-equal": { label: "Is it the target?", why: "If so, we're done.", explain: (e) => (result(e) ? `${num(e, "total")} equals the target.` : `${num(e, "total")} isn't ${num(e, "target")}.`) },
  "return-found": { label: "Return the pair", why: "Report the two positions.", explain: (e) => `Return [${num(e, "left")}, ${num(e, "right")}] after ${plural(stat(e, "Pairs checked"), "pair")}.` },
  "check-less": {
    label: "Too small or too big?",
    why: "Sorted order tells us which pointer to move: to grow the sum, move left right; to shrink it, move right left.",
    explain: (e) => (result(e) ? `${num(e, "total")} < ${num(e, "target")}: too small. arr[left] can't be in any pair (even with the largest value it's too small), so move left.` : `${num(e, "total")} > ${num(e, "target")}: too big. arr[right] can't be in any pair, so move right.`),
  },
  "move-left": { label: "Move left inward", why: "Discard the smallest value.", explain: (e) => `left = ${num(e, "left")}.`, langNotes: { python: "Python uses `+= 1` instead of `++`." } },
  "move-right": { label: "Move right inward", why: "Discard the largest value.", explain: (e) => `right = ${num(e, "right")}.` },
  "return-none": { label: "No pair", why: "The pointers met without finding the target sum.", explain: () => "Return an empty array." },
};

export const pairSumTwoPointers: Approach<PairInput> = {
  id: "two-pointers",
  label: "Two Pointers",
  summary: "Start at both ends of the sorted array and move one pointer inward depending on whether the sum is too small or too big.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(1)", average: "O(n)", worst: "O(n)", space: "O(1)", why: "Each step moves one pointer inward, so there are at most n - 1 steps. Only two indexes are stored. It relies on the array being sorted." },
  metric: finalStat("Pairs checked", "pairs checked"),
  run: tracePairSum,
  precondition: (i) => (isSortedAscending(i.arr) ? null : "Two pointers needs the array sorted from smallest to largest."),
  fix: { label: "Sort the array", apply: (i) => ({ ...i, arr: [...i.arr].sort((a, b) => a - b) }) },
};
