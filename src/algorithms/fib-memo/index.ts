import { parseSource } from "../../engine/source";
import { finalStat, num, result, returned, stat, val } from "../kit";
import type { Approach, StepDef } from "../types";
import type { NInput } from "../problems/recursion";
import { traceFibMemo } from "./trace";
import javascript from "./code/fibMemo.js?raw";
import java from "./code/FibMemo.java?raw";
import python from "./code/fib_memo.py?raw";

const steps: Record<string, StepDef<NInput>> = {
  start: { label: "Memoized Fibonacci", why: "Memoization = recursion + a cache. Each fib(k) is computed once, stored, and reused.", explain: (e) => `Compute fib(${num(e, "n")}).` },
  "init-memo": { label: "Create the cache", why: "memo maps n → fib(n) for everything computed so far.", explain: () => "memo is empty." },
  call: { label: "Start the recursion", why: "The helper does the work, sharing one memo.", explain: (e) => `Call fib(${num(e, "n")}, memo).` },
  return: { label: "Return the answer", why: "Done.", explain: (e) => `fib(${num(e, "n")}) = ${num(e, "answer")}.` },
  enter: { label: "Call fib(n)", why: "Same recursion as before…", explain: (e) => `fib(${num(e, "n")}). Calls so far: ${stat(e, "Calls")}.` },
  base: { label: "Base case?", why: "fib(0) = 0, fib(1) = 1.", explain: (e) => (result(e) ? `${num(e, "n")} is a base case.` : `${num(e, "n")} isn't a base case.`) },
  "base-return": { label: "Return n", why: "Base cases are free.", explain: (e) => `Return ${num(e, "n")}.` },
  "check-memo": { label: "Already computed?", why: "…but first check the cache. This one check is what removes the exponential blow-up.", explain: (e) => (result(e) ? `Yes! memo has fib(${num(e, "n")}).` : `No, fib(${num(e, "n")}) hasn't been computed yet.`), langNotes: { python: "`n in memo` checks the dict's keys." } },
  "memo-hit": { label: "Reuse the stored value", why: "No recursion needed: this whole subtree is skipped.", explain: (e) => `Return memo[${num(e, "n")}] = ${returned(e)}. Hits so far: ${stat(e, "Memo hits")}.` },
  "call-left": { label: "Compute fib(n - 1)", why: "Computed once, then cached.", explain: (e) => `Call fib(${num(e, "n") - 1}).` },
  "call-right": { label: "Compute fib(n - 2)", why: "This will be a cache hit: the left call already stored it.", explain: (e) => `a = ${num(e, "a")}. Call fib(${num(e, "n") - 2}).` },
  store: { label: "Save the result", why: "Every later request for fib(n) is now O(1).", explain: (e) => `memo[${num(e, "n")}] = ${num(e, "a")} + ${num(e, "b")} = ${num(e, "a") + num(e, "b")}. The memo now holds ${Object.keys(val(e, "memo") as object).length} value(s).` },
  combine: { label: "Return the sum", why: "Same answer as plain recursion, far fewer calls.", explain: (e) => `${num(e, "a")} + ${num(e, "b")} = ${returned(e)}.` },
};

export const fibMemo: Approach<NInput> = {
  id: "memoization",
  label: "Memoization",
  summary: "Top-down: the same recursion, but each result is cached the first time it's computed.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(1)", average: "O(n)", worst: "O(n)", space: "O(n)", why: "Each fib(k) for k = 2..n is computed once; every other request is an O(1) lookup. About 2n calls in total. The memo and the call stack each hold up to n entries." },
  metric: finalStat("Calls"),
  run: traceFibMemo,
  precondition: (i) => (i.n <= 15 ? null : "The recursion tree gets too wide to draw beyond n = 15. Tabulation and the space-optimized version handle up to 20."),
  fix: { label: "Use n = 15", apply: () => ({ n: 15 }) },
};
