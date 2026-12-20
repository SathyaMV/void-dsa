import { parseSource } from "../../engine/source";
import { finalStat, num, result, returned, stat } from "../kit";
import type { Approach, StepDef } from "../types";
import type { NInput } from "../problems/recursion";
import { traceFactorialRecursive } from "./trace";
import javascript from "./code/factorial.js?raw";
import java from "./code/Factorial.java?raw";
import python from "./code/factorial.py?raw";

const steps: Record<string, StepDef<NInput>> = {
  enter: { label: "Call factorial(n)", why: "Recursion: a function solves a problem by calling itself on a smaller version. n! = n × (n - 1)!.", explain: (e) => `factorial(${num(e, "n")}) starts. The call stack is now ${stat(e, "Depth")} deep.` },
  base: { label: "Base case?", why: "Every recursion needs a stopping point; without it, calls would never end (stack overflow).", explain: (e) => (result(e) ? `${num(e, "n")} ≤ 1: we know the answer directly.` : `${num(e, "n")} > 1: we need (n - 1)! first.`) },
  "base-return": { label: "Return 1", why: "0! = 1! = 1. Now the waiting calls can finish one by one.", explain: () => "Return 1." },
  recurse: { label: "Ask for (n - 1)!", why: "This call pauses here until the smaller call returns. Watch the call stack grow.", explain: (e) => `Call factorial(${num(e, "n") - 1}) and wait.` },
  combine: { label: "Multiply and return", why: "With (n - 1)! known, one multiplication finishes this call. The stack shrinks.", explain: (e) => `${num(e, "n")} × ${num(e, "sub")} = ${returned(e)}.` },
};

export const factorialRecursive: Approach<NInput> = {
  id: "recursive",
  label: "Recursion",
  summary: "factorial(n) = n × factorial(n - 1), stopping at factorial(1) = 1.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(n)", average: "O(n)", worst: "O(n)", space: "O(n)", why: "n calls, each doing one multiplication. All n calls are on the stack at the deepest point, so memory grows with n, unlike the loop." },
  metric: finalStat("Calls"),
  run: traceFactorialRecursive,
};
