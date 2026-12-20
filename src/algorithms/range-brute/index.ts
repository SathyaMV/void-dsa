import { parseSource } from "../../engine/source";
import { arr, finalStat, firstSince, forEachText, forText, num, result } from "../kit";
import type { Approach, StepDef } from "../types";
import type { RangeInput } from "../problems/arrays";
import { traceRangeBrute } from "./trace";
import javascript from "./code/rangeSums.js?raw";
import java from "./code/RangeSums.java?raw";
import python from "./code/range_sums.py?raw";

const steps: Record<string, StepDef<RangeInput>> = {
  enter: { label: "Start", why: "Answer several \"sum of arr[l..r]\" questions. Brute force adds up each range separately.", explain: (e) => `${(e.vars.queries?.value as unknown[]).length} queries on [${arr(e, "arr").join(", ")}].` },
  "init-answers": { label: "Empty answer list", why: "One answer per query, in order.", explain: () => "answers = []." },
  loop: {
    label: "Next query",
    why: "Each query gives an inclusive index range l..r.",
    explain: (e) => (result(e) ? forEachText({ v: "[l, r]", value: [num(e, "l"), num(e, "r")], holds: true, source: "queries" }) : forEachText({ v: "[l, r]", value: undefined, holds: false, source: "queries" })),
    langNotes: { javascript: "`const [l, r]` unpacks the pair (destructuring).", java: "Java has no unpacking, so we read `q[0]` and `q[1]`.", python: "`for l, r in queries` unpacks each pair." },
  },
  "init-total": { label: "Reset the total", why: "Start this query's sum from zero.", explain: () => "total = 0." },
  inner: { label: "Next index in the range", why: "Visit every index from l to r.", explain: (e, { lang, events }) => forText(lang, { v: "i", value: num(e, "i"), first: firstSince(e, events, "init-total"), holds: result(e), cond: `${num(e, "i")} <= ${num(e, "r")}`, range: "range(l, r + 1)" }) },
  add: { label: "Add arr[i]", why: "Accumulate the range sum.", explain: (e) => `total += ${arr(e, "arr")[num(e, "i")]} → ${num(e, "total")}.` },
  push: { label: "Record the answer", why: "Save this query's result.", explain: (e) => `sum(arr[${num(e, "l")}..${num(e, "r")}]) = ${num(e, "total")}.` },
  return: { label: "Return all answers", why: "Every query is answered.", explain: (e) => `Return [${arr(e, "answers").join(", ")}].` },
};

export const rangeBrute: Approach<RangeInput> = {
  id: "brute-force",
  label: "Brute Force",
  summary: "For every query, loop over its range and add the values.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(q)", average: "O(q·n)", worst: "O(q·n)", space: "O(1)", why: "Each of the q queries can cover up to n values. With many queries on a big array, this repeats the same additions again and again. (The answers list itself isn't counted.)" },
  metric: finalStat("Additions"),
  run: traceRangeBrute,
};
