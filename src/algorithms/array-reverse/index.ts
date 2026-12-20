import { parseSource } from "../../engine/source";
import { arr, finalStat, num, result } from "../kit";
import type { Approach, StepDef } from "../types";
import type { ArrayOpInput } from "../problems/arrays";
import { traceArrayReverse } from "./trace";
import javascript from "./code/reverse.js?raw";
import java from "./code/Reverse.java?raw";
import python from "./code/reverse.py?raw";

const steps: Record<string, StepDef<ArrayOpInput>> = {
  enter: { label: "Start", why: "Reverse in place by swapping mirrored pairs from the outside in, without a second array.", explain: (e) => `Reverse [${arr(e, "arr").join(", ")}].` },
  "init-left": { label: "Left end", why: "Start at the first element.", explain: () => "left = 0." },
  "init-right": { label: "Right end", why: "Start at the last element.", explain: (e) => `right = ${num(e, "right")}.` },
  loop: { label: "Pointers haven't met?", why: "When they meet, every pair has been swapped. (An odd middle element stays put.)", explain: (e) => (result(e) ? `${num(e, "left")} < ${num(e, "right")}: swap another pair.` : "The pointers met: the array is reversed.") },
  swap: { label: "Swap the pair", why: "Exchange the mirrored elements.", explain: (e) => `arr[${num(e, "left")}] ↔ arr[${num(e, "right")}]: now ${arr(e, "arr")[num(e, "left")]} and ${arr(e, "arr")[num(e, "right")]}.`, langNotes: { java: "Swap through a `temp` variable.", python: "Tuple assignment swaps in one line." } },
  "move-left": { label: "Move left inward", why: "Next pair.", explain: (e) => `left = ${num(e, "left")}.` },
  "move-right": { label: "Move right inward", why: "Next pair.", explain: (e) => `right = ${num(e, "right")}.` },
  return: { label: "Return the array", why: "Reversed in place.", explain: (e) => `[${arr(e, "arr").join(", ")}].` },
};

export const arrayReverse: Approach<ArrayOpInput> = {
  id: "reverse",
  label: "Reverse in Place",
  summary: "Swap the first and last elements, then move both pointers inward until they meet.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(n)", average: "O(n)", worst: "O(n)", space: "O(1)", why: "n/2 swaps, and only two indexes of extra memory." },
  metric: finalStat("Swaps"),
  run: traceArrayReverse,
};
