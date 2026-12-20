import { parseSource } from "../../engine/source";
import { arr, forText, num, plural, result, stat } from "../kit";
import type { Approach, StepDef } from "../types";
import type { SearchInput } from "../problems/searching";
import { traceLinearSearch } from "./trace";
import javascript from "./code/linearSearch.js?raw";
import java from "./code/LinearSearch.java?raw";
import python from "./code/linear_search.py?raw";

const steps: Record<string, StepDef<SearchInput>> = {
  enter: {
    label: "Start the search",
    why: "Linear search works on any array, sorted or not: it simply looks at every element in turn.",
    explain: (e) => `We look for ${num(e, "target")} in ${plural(arr(e, "arr").length, "number")}, starting from the left.`,
  },
  loop: {
    label: "Move to the next element",
    why: "The loop visits indexes 0, 1, 2, … until it runs out of elements.",
    explain: (e, { lang, events }) => {
      const n = arr(e, "arr").length;
      const first = events.findIndex((x) => x.stepId === "loop") === e.index;
      return forText(lang, { v: "i", value: num(e, "i"), first, holds: result(e), cond: `${num(e, "i")} < ${n}`, range: `range(${n})` });
    },
    langNotes: {
      javascript: "`let i` exists only inside the loop.",
      java: "`int i` exists only inside the loop.",
      python: "`range(len(arr))` produces 0, 1, …, len(arr) - 1.",
    },
  },
  check: {
    label: "Is this the target?",
    why: "We compare the current element with the target. That's the only work linear search does.",
    explain: (e) => {
      const i = num(e, "i");
      const x = arr(e, "arr")[i];
      return result(e) ? `arr[${i}] is ${x}, which equals the target ${num(e, "target")}. Found it!` : `arr[${i}] is ${x}, not ${num(e, "target")}. Keep going.`;
    },
    langNotes: { javascript: "`===` compares without type conversion." },
  },
  "return-found": {
    label: "Return the index",
    why: "We stop as soon as we find the target and report where it is.",
    explain: (e) => `Return ${num(e, "i")} after ${plural(stat(e, "Comparisons"), "comparison")}.`,
  },
  "return-not-found": {
    label: "Report \"not found\"",
    why: "We checked every element and none matched, so the target isn't in the array.",
    explain: (e) => `All ${arr(e, "arr").length} elements checked; ${num(e, "target")} isn't there. Return -1.`,
  },
};

export const linearSearch: Approach<SearchInput> = {
  id: "linear-search",
  label: "Linear Search",
  summary: "Check every element from left to right until you find the target.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: {
    best: "O(1)",
    average: "O(n)",
    worst: "O(n)",
    space: "O(1)",
    why: "In the worst case (target at the end or missing) we compare with all n elements, so the work grows in step with n. If the target is first, one comparison is enough. Only the index i is stored.",
  },
  complexityNote: (t) => {
    const n = (t.events[0]?.vars.arr?.value as number[] | undefined)?.length ?? 0;
    const c = Number(t.events.at(-1)?.viz.stats.find((s) => s.label === "Comparisons")?.value ?? 0);
    return `Your input: n = ${n}. This run made ${plural(c, "comparison")}; the worst case is ${n}.`;
  },
  metric: { label: "comparisons", of: (t) => Number(t.events.at(-1)?.viz.stats.find((s) => s.label === "Comparisons")?.value ?? 0) },
  run: traceLinearSearch,
};
