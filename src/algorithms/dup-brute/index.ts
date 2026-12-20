import { parseSource } from "../../engine/source";
import { arr, finalStat, firstSince, forText, num, plural, result, stat } from "../kit";
import type { Approach, StepDef } from "../types";
import type { ListInput } from "../problems/arrays";
import { traceDupBrute } from "./trace";
import javascript from "./code/containsDuplicate.js?raw";
import java from "./code/ContainsDuplicate.java?raw";
import python from "./code/contains_duplicate.py?raw";

const steps: Record<string, StepDef<ListInput>> = {
  enter: { label: "Start", why: "Does any value appear twice? Brute force compares every pair.", explain: (e) => `Check [${arr(e, "nums").join(", ")}] for repeats.` },
  outer: { label: "Pick a value", why: "i picks the first value of each pair.", explain: (e, { lang, events }) => forText(lang, { v: "i", value: num(e, "i"), first: firstSince(e, events, "enter"), holds: result(e), cond: `${num(e, "i")} < nums.length`, range: "range(len(nums))" }) },
  inner: { label: "Compare with a later value", why: "j only looks to the right of i, so each pair is checked once.", explain: (e, { lang, events }) => forText(lang, { v: "j", value: num(e, "j"), first: firstSince(e, events, "outer"), holds: result(e), cond: `${num(e, "j")} < nums.length`, range: "range(i + 1, len(nums))" }) },
  check: { label: "Same value?", why: "Equal values at two different positions means a duplicate.", explain: (e) => { const a = arr(e, "nums"); return `${a[num(e, "i")]} vs ${a[num(e, "j")]}: ${result(e) ? "a duplicate!" : "different."}`; } },
  "return-true": { label: "Found a duplicate", why: "One repeat is enough to answer.", explain: (e) => `Return true after ${plural(stat(e, "Comparisons"), "comparison")}.`, langNotes: { python: "Python writes `True` with a capital T." } },
  "return-false": { label: "All values are distinct", why: "Every pair was different.", explain: (e) => `Return false after ${plural(stat(e, "Comparisons"), "comparison")}.` },
};

export const dupBrute: Approach<ListInput> = {
  id: "brute-force",
  label: "Brute Force",
  summary: "Compare every pair of values.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(1)", average: "O(n²)", worst: "O(n²)", space: "O(1)", why: "n(n - 1)/2 pairs in the worst case (no duplicates). No extra memory." },
  metric: finalStat("Comparisons"),
  run: traceDupBrute,
};
