import { parseSource } from "../../engine/source";
import { finalStat, firstSince, forText, num, result } from "../kit";
import type { Approach, StepDef } from "../types";
import type { NInput } from "../problems/recursion";
import { traceFibOptimized } from "./trace";
import javascript from "./code/fib.js?raw";
import java from "./code/Fib.java?raw";
import python from "./code/fib.py?raw";

const steps: Record<string, StepDef<NInput>> = {
  enter: { label: "Constant-space Fibonacci", why: "Each step only needs the previous two values, so we can drop the whole table and keep just two variables.", explain: (e) => `Compute fib(${num(e, "n")}).` },
  base: { label: "Tiny n?", why: "Handle 0 and 1 directly.", explain: (e) => (result(e) ? `n = ${num(e, "n")}.` : "Iterate.") },
  "base-return": { label: "Return n", why: "fib(0) = 0, fib(1) = 1.", explain: (e) => `Return ${num(e, "n")}.` },
  "init-prev": { label: "prev = fib(0)", why: "The older of the two values.", explain: () => "prev = 0." },
  "init-curr": { label: "curr = fib(1)", why: "The newer value.", explain: () => "curr = 1." },
  loop: { label: "Next Fibonacci number", why: "Advance i from 2 to n.", explain: (e, { lang, events }) => forText(lang, { v: "i", value: num(e, "i"), first: firstSince(e, events, "init-curr"), holds: result(e), cond: `${num(e, "i")} <= ${num(e, "n")}`, range: "range(2, n + 1)" }) },
  compute: { label: "Add the last two", why: "fib(i) = fib(i - 1) + fib(i - 2).", explain: (e) => `nxt = ${num(e, "prev")} + ${num(e, "curr")} = ${num(e, "nxt")} = fib(${num(e, "i")}).` },
  "shift-prev": { label: "Slide prev forward", why: "Forget the oldest value; it's never needed again.", explain: (e) => `prev = ${num(e, "prev")}.` },
  "shift-curr": { label: "Slide curr forward", why: "curr now holds fib(i).", explain: (e) => `curr = ${num(e, "curr")}.` },
  return: { label: "Return curr", why: "curr = fib(n).", explain: (e) => `fib(${num(e, "n")}) = ${num(e, "curr")}.` },
};

export const fibOptimized: Approach<NInput> = {
  id: "space-optimized",
  label: "Space Optimized",
  summary: "Keep only the last two values instead of a whole table.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(1)", average: "O(n)", worst: "O(n)", space: "O(1)", why: "The same n - 1 additions as tabulation, but only three variables instead of n + 1 table slots." },
  metric: finalStat("Additions"),
  run: traceFibOptimized,
};
