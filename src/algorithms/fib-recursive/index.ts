import { parseSource } from "../../engine/source";
import { finalStat, num, result, returned, stat } from "../kit";
import type { Approach, StepDef } from "../types";
import type { NInput } from "../problems/recursion";
import { traceFibRecursive } from "./trace";
import javascript from "./code/fib.js?raw";
import java from "./code/Fib.java?raw";
import python from "./code/fib.py?raw";

const steps: Record<string, StepDef<NInput>> = {
  enter: { label: "Call fib(n)", why: "fib(n) = fib(n - 1) + fib(n - 2). The direct translation into code calls itself twice.", explain: (e) => `fib(${num(e, "n")}) starts. Calls so far: ${stat(e, "Calls")}.` },
  base: { label: "Base case?", why: "fib(0) = 0 and fib(1) = 1 stop the recursion.", explain: (e) => (result(e) ? `n = ${num(e, "n")} is a base case.` : `n = ${num(e, "n")} needs two smaller results.`) },
  "base-return": { label: "Return n", why: "The answer for 0 and 1 is n itself.", explain: (e) => `Return ${num(e, "n")}.` },
  "call-left": { label: "Compute fib(n - 1)", why: "This whole subtree must finish before the right call starts.", explain: (e) => `Call fib(${num(e, "n") - 1}).` },
  "call-right": { label: "Compute fib(n - 2)", why: "Notice: this subproblem was ALREADY solved inside the left call, but plain recursion forgets it and solves it again.", explain: (e) => `a = ${num(e, "a")}. Now call fib(${num(e, "n") - 2}).` },
  combine: { label: "Add and return", why: "Combine the two halves.", explain: (e) => `${num(e, "a")} + ${num(e, "b")} = ${returned(e)}. Repeated calls so far: ${stat(e, "Repeated calls")}.` },
};

export const fibRecursive: Approach<NInput> = {
  id: "recursion",
  label: "Recursion",
  summary: "Call fib(n - 1) and fib(n - 2) and add them. Simple, but it recomputes the same values again and again.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(1)", average: "O(2ⁿ)", worst: "O(2ⁿ)", space: "O(n)", why: "Every call (except base cases) makes two more, so the call tree roughly doubles with each level: fib(20) needs 21,891 calls. The stack is at most n deep." },
  metric: finalStat("Calls"),
  run: traceFibRecursive,
  precondition: (i) => (i.n <= 7 ? null : `Plain recursion makes ${(() => { const c = (k: number): number => (k <= 1 ? 1 : 1 + c(k - 1) + c(k - 2)); return c(i.n).toLocaleString(); })()} calls for n = ${i.n}: too many to draw. That explosion is the lesson!`),
  fix: { label: "Use n = 7", apply: () => ({ n: 7 }) },
};
