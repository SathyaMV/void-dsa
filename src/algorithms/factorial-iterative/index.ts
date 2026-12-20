import { parseSource } from "../../engine/source";
import { finalStat, firstSince, forText, num, result } from "../kit";
import type { Approach, StepDef } from "../types";
import type { NInput } from "../problems/recursion";
import { traceFactorialIterative } from "./trace";
import javascript from "./code/factorial.js?raw";
import java from "./code/Factorial.java?raw";
import python from "./code/factorial.py?raw";

const steps: Record<string, StepDef<NInput>> = {
  enter: { label: "Compute n! with a loop", why: "n! = 1 × 2 × … × n. Iteration repeats a block of code with a loop, keeping a running result.", explain: (e) => `Compute ${num(e, "n")}!.` },
  init: { label: "Start from 1", why: "1 is the identity for multiplication, and 0! = 1! = 1.", explain: () => "result = 1." },
  loop: { label: "Next factor", why: "Multiply by 2, 3, …, n in turn. (Multiplying by 1 would change nothing.)", explain: (e, { lang, events }) => forText(lang, { v: "i", value: num(e, "i"), first: firstSince(e, events, "init"), holds: result(e), cond: `${num(e, "i")} <= ${num(e, "n")}`, range: "range(2, n + 1)" }) },
  multiply: { label: "Multiply it in", why: "Accumulate the product.", explain: (e) => `result *= ${num(e, "i")} → ${num(e, "result")}.`, langNotes: { java: "`int` overflows after 12!; use `long` for bigger n." } },
  return: { label: "Return the product", why: "All factors multiplied.", explain: (e) => `${num(e, "n")}! = ${num(e, "result")}.` },
};

export const factorialIterative: Approach<NInput> = {
  id: "iterative",
  label: "Iteration",
  summary: "Multiply a running result by 2, 3, …, n in a loop.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(n)", average: "O(n)", worst: "O(n)", space: "O(1)", why: "n - 1 multiplications and two variables, no matter how big n is." },
  metric: finalStat("Multiplications"),
  run: traceFactorialIterative,
};
