import { parseSource } from "../../engine/source";
import { arr, finalStat, firstSince, forText, num, plural, result, stat } from "../kit";
import type { Approach, StepDef } from "../types";
import type { PairInput } from "../problems/arrays";
import { traceTwoSumBrute } from "./trace";
import javascript from "./code/twoSum.js?raw";
import java from "./code/TwoSum.java?raw";
import python from "./code/two_sum.py?raw";

const steps: Record<string, StepDef<PairInput>> = {
  enter: { label: "Start", why: "Brute force: try every pair of positions until two numbers add up to the target.", explain: (e) => `Find two different positions in [${arr(e, "nums").join(", ")}] whose values add up to ${num(e, "target")}.` },
  outer: {
    label: "Pick the first number",
    why: "i chooses the first number of the pair.",
    explain: (e, { lang, events }) => forText(lang, { v: "i", value: num(e, "i"), first: firstSince(e, events, "enter"), holds: result(e), cond: `${num(e, "i")} < nums.length`, range: "range(len(nums))" }),
  },
  inner: {
    label: "Pick the second number",
    why: "j starts just after i, so each pair is tried once and a number is never paired with itself.",
    explain: (e, { lang, events }) => forText(lang, { v: "j", value: num(e, "j"), first: firstSince(e, events, "outer"), holds: result(e), cond: `${num(e, "j")} < nums.length`, range: "range(i + 1, len(nums))" }),
  },
  check: {
    label: "Do they add up?",
    why: "This is the test for every candidate pair.",
    explain: (e) => {
      const a = arr(e, "nums");
      const i = num(e, "i"), j = num(e, "j");
      return `nums[${i}] + nums[${j}] = ${a[i]} + ${a[j]} = ${(a[i] as number) + (a[j] as number)}. ${result(e) ? "That's the target!" : `Not ${num(e, "target")}.`}`;
    },
  },
  "return-found": { label: "Return the pair", why: "We return the two indexes, not the values.", explain: (e) => `Return [${num(e, "i")}, ${num(e, "j")}] after checking ${plural(stat(e, "Pairs checked"), "pair")}.`, langNotes: { java: "`new int[] {i, j}` creates and fills an array in one expression." } },
  "return-none": { label: "No pair found", why: "Every pair was tried; none adds up to the target.", explain: (e) => `Checked all ${plural(stat(e, "Pairs checked"), "pair")}. Return an empty array.` },
};

export const twoSumBrute: Approach<PairInput> = {
  id: "brute-force",
  label: "Brute Force",
  summary: "Try every pair (i, j) with i < j and check whether the two values add up to the target.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(1)", average: "O(n²)", worst: "O(n²)", space: "O(1)", why: "There are n(n - 1)/2 pairs, and in the worst case we check them all. No extra memory beyond two indexes." },
  metric: finalStat("Pairs checked", "pairs checked"),
  run: traceTwoSumBrute,
};
