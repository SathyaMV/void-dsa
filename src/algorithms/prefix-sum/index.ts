import { parseSource } from "../../engine/source";
import { arr, finalStat, firstSince, forEachText, forText, num, result } from "../kit";
import type { Approach, StepDef } from "../types";
import type { RangeInput } from "../problems/arrays";
import { tracePrefixSum } from "./trace";
import javascript from "./code/rangeSums.js?raw";
import java from "./code/RangeSums.java?raw";
import python from "./code/range_sums.py?raw";

const steps: Record<string, StepDef<RangeInput>> = {
  enter: { label: "Start", why: "Precompute running totals once; then any range sum is one subtraction.", explain: (e) => `${(e.vars.queries?.value as unknown[]).length} queries on [${arr(e, "arr").join(", ")}].` },
  "init-prefix": { label: "Make the prefix array", why: "prefix has one extra slot: prefix[0] = 0 (the sum of nothing) makes the formula work for ranges starting at 0.", explain: (e) => `prefix has ${arr(e, "prefix").length} zeros.`, langNotes: { java: "`new int[n]` is already filled with zeros.", python: "`[0] * k` makes a list of k zeros." } },
  "build-loop": { label: "Next running total", why: "Fill prefix from left to right.", explain: (e, { lang, events }) => forText(lang, { v: "i", value: num(e, "i"), first: firstSince(e, events, "init-prefix"), holds: result(e), cond: `${num(e, "i")} < ${arr(e, "arr").length}`, range: "range(len(arr))" }) },
  build: { label: "Extend the running total", why: "The sum of the first i + 1 values is the sum of the first i, plus arr[i].", explain: (e) => { const i = num(e, "i"); return `prefix[${i + 1}] = prefix[${i}] + arr[${i}] = ${arr(e, "prefix")[i]} + ${arr(e, "arr")[i]} = ${arr(e, "prefix")[i + 1]}.`; } },
  "init-answers": { label: "Empty answer list", why: "One answer per query.", explain: () => "answers = []." },
  loop: { label: "Next query", why: "Each query is l..r inclusive.", explain: (e) => forEachText({ v: "[l, r]", value: result(e) ? [num(e, "l"), num(e, "r")] : undefined, holds: result(e), source: "queries" }) },
  answer: {
    label: "Answer with one subtraction",
    why: "prefix[r + 1] is the sum of arr[0..r]; prefix[l] is the sum of arr[0..l-1]. Subtracting leaves exactly arr[l..r].",
    explain: (e) => { const l = num(e, "l"), r = num(e, "r"); const p = arr(e, "prefix"); return `prefix[${r + 1}] - prefix[${l}] = ${p[r + 1]} - ${p[l]} = ${arr(e, "answers").at(-1)}.`; },
  },
  return: { label: "Return all answers", why: "Every query answered in O(1).", explain: (e) => `Return [${arr(e, "answers").join(", ")}].` },
};

export const prefixSum: Approach<RangeInput> = {
  id: "prefix-sum",
  label: "Prefix Sum",
  summary: "Build running totals once, then answer each range query as prefix[r + 1] - prefix[l].",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(n + q)", average: "O(n + q)", worst: "O(n + q)", space: "O(n)", why: "Building the prefix array costs n additions; each query is then one subtraction. The prefix array uses n + 1 extra slots." },
  metric: finalStat("Additions", "additions"),
  run: tracePrefixSum,
};
