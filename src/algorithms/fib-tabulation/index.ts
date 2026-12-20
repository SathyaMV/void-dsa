import { parseSource } from "../../engine/source";
import { arr, finalStat, firstSince, forText, num, result } from "../kit";
import type { Approach, StepDef } from "../types";
import type { NInput } from "../problems/recursion";
import { traceFibTabulation } from "./trace";
import javascript from "./code/fib.js?raw";
import java from "./code/Fib.java?raw";
import python from "./code/fib.py?raw";

const steps: Record<string, StepDef<NInput>> = {
  enter: { label: "Bottom-up Fibonacci", why: "Tabulation fills a table from the smallest subproblem up, so every value we need is already there. No recursion.", explain: (e) => `Compute fib(${num(e, "n")}).` },
  base: { label: "Tiny n?", why: "fib(0) and fib(1) need no table.", explain: (e) => (result(e) ? `n = ${num(e, "n")}: answer directly.` : "Build the table.") },
  "base-return": { label: "Return n", why: "fib(0) = 0, fib(1) = 1.", explain: (e) => `Return ${num(e, "n")}.` },
  "init-dp": { label: "Create the table", why: "dp[i] will hold fib(i). n + 1 slots for 0..n.", explain: (e) => `dp has ${num(e, "n") + 1} slots.`, langNotes: { java: "`new int[n + 1]` starts as zeros, so dp[0] = 0 already.", python: "`[0] * (n + 1)` makes n + 1 zeros." } },
  seed: { label: "Seed fib(1) = 1", why: "dp[0] = 0 is already in place; the table needs both seeds.", explain: () => "dp[1] = 1." },
  loop: { label: "Next entry", why: "Fill left to right, so dp[i - 1] and dp[i - 2] are always ready.", explain: (e, { lang, events }) => forText(lang, { v: "i", value: num(e, "i"), first: firstSince(e, events, "seed"), holds: result(e), cond: `${num(e, "i")} <= ${num(e, "n")}`, range: "range(2, n + 1)" }) },
  fill: { label: "dp[i] = dp[i - 1] + dp[i - 2]", why: "The recurrence, read straight from the table.", explain: (e) => { const d = arr(e, "dp"); const i = num(e, "i"); return `dp[${i}] = ${d[i - 1]} + ${d[i - 2]} = ${d[i]}.`; } },
  return: { label: "Return dp[n]", why: "The last entry is the answer.", explain: (e) => `fib(${num(e, "n")}) = ${arr(e, "dp")[num(e, "n")]}.` },
};

export const fibTabulation: Approach<NInput> = {
  id: "tabulation",
  label: "Tabulation",
  summary: "Bottom-up: fill dp[0..n] from the smallest values up with dp[i] = dp[i - 1] + dp[i - 2].",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(1)", average: "O(n)", worst: "O(n)", space: "O(n)", why: "One addition per entry and no function-call overhead. The table has n + 1 entries." },
  metric: finalStat("Additions"),
  run: traceFibTabulation,
};
