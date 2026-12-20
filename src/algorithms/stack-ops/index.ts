import { parseSource } from "../../engine/source";
import { arr, firstSince, forText, list, num, result } from "../kit";
import type { Approach, StepDef } from "../types";
import type { OpsInput } from "../problems/collections";
import { traceStackOps } from "./trace";
import javascript from "./code/runStack.js?raw";
import java from "./code/RunStack.java?raw";
import python from "./code/run_stack.py?raw";

const op = (e: Parameters<StepDef<OpsInput>["explain"]>[0]) => (e.vars.ops?.value as string[])[num(e, "k")];
const stackVals = (e: Parameters<StepDef<OpsInput>["explain"]>[0]) => arr(e, "stack");

const steps: Record<string, StepDef<OpsInput>> = {
  enter: { label: "Start", why: "A stack is last in, first out (LIFO): like a pile of plates, you only touch the top.", explain: (e) => `Run ${(e.vars.ops?.value as string[]).length} operations on an empty stack.` },
  init: { label: "Create an empty stack", why: "Every operation works on the top of this stack.", explain: () => "stack is empty.", langNotes: { javascript: "A plain array works as a stack: `push` and `pop` both work at the end.", java: "`ArrayDeque` is the recommended stack in Java (prefer it over the old `Stack` class).", python: "A list works as a stack: `append` and `pop` both work at the end." } },
  "init-out": { label: "Collect results", why: "pop and peek produce values; we record them in order.", explain: () => "out = []." },
  loop: { label: "Next operation", why: "Process the operations in order.", explain: (e, { lang, events }) => forText(lang, { v: "k", value: num(e, "k"), first: firstSince(e, events, "init-out"), holds: result(e), cond: `${num(e, "k")} < ops.length`, range: "range(len(ops))" }) },
  "is-push": { label: "Is it push?", why: "Choose what to do based on the operation name.", explain: (e) => (result(e) ? `ops[${num(e, "k")}] is "push".` : `ops[${num(e, "k")}] is "${op(e)}", not push.`), langNotes: { java: "Compare strings with `.equals()`, not `==`." } },
  push: { label: "Push onto the top", why: "New items always go on top. O(1).", explain: (e) => `Push ${(e.vars.vals?.value as number[])[num(e, "k")]}. Stack (bottom → top): ${list(stackVals(e))}.` },
  "is-pop": { label: "Is it pop?", why: "pop removes the top item.", explain: (e) => (result(e) ? "Yes, pop." : "No, so it's peek.") },
  pop: { label: "Pop the top", why: "The most recently pushed item leaves first. That's LIFO. O(1).", explain: (e) => `Popped ${arr(e, "out").at(-1)}. Stack: ${list(stackVals(e))}.` },
  peek: { label: "Peek at the top", why: "Look without removing. O(1).", explain: (e) => `The top is ${arr(e, "out").at(-1)}; the stack is unchanged.`, langNotes: { javascript: "`stack[stack.length - 1]` reads the last element.", python: "`stack[-1]` reads the last element." } },
  return: { label: "Return the results", why: "Values produced by pop and peek, in order.", explain: (e) => `out = ${list(arr(e, "out"))}.` },
};

export const stackOps: Approach<OpsInput> = {
  id: "array-stack",
  label: "Array-backed Stack",
  summary: "Push and pop at the end of a dynamic array: last in, first out.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(1) per op", average: "O(1) per op", worst: "O(1) per op", space: "O(n)", why: "push, pop and peek all work at the top (the end of the array), so none of them depend on how many items are stored. The stack holds up to n items." },
  run: traceStackOps,
};
