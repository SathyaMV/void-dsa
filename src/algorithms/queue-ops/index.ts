import { parseSource } from "../../engine/source";
import { arr, firstSince, forText, list, num, result } from "../kit";
import type { Approach, StepDef } from "../types";
import type { OpsInput } from "../problems/collections";
import { traceQueueOps } from "./trace";
import javascript from "./code/runQueue.js?raw";
import java from "./code/RunQueue.java?raw";
import python from "./code/run_queue.py?raw";

const op = (e: Parameters<StepDef<OpsInput>["explain"]>[0]) => (e.vars.ops?.value as string[])[num(e, "k")];

const steps: Record<string, StepDef<OpsInput>> = {
  enter: { label: "Start", why: "A queue is first in, first out (FIFO): like a line at a ticket counter, people join at the rear and leave from the front.", explain: (e) => `Run ${(e.vars.ops?.value as string[]).length} operations on an empty queue.` },
  init: {
    label: "Create an empty queue",
    why: "Items join at the rear and leave from the front.",
    explain: () => "queue is empty.",
    langNotes: { javascript: "An array works, but `shift()` moves every element left, so it's O(n). Real code uses a deque or a linked list.", java: "`ArrayDeque` implements `Queue` with O(1) offer and poll.", python: "`collections.deque` gives O(1) appends and pops at both ends; `list.pop(0)` would be O(n)." },
  },
  "init-out": { label: "Collect results", why: "dequeue and front produce values.", explain: () => "out = []." },
  loop: { label: "Next operation", why: "Process the operations in order.", explain: (e, { lang, events }) => forText(lang, { v: "k", value: num(e, "k"), first: firstSince(e, events, "init-out"), holds: result(e), cond: `${num(e, "k")} < ops.length`, range: "range(len(ops))" }) },
  "is-enqueue": { label: "Is it enqueue?", why: "Choose by operation name.", explain: (e) => (result(e) ? "Yes, enqueue." : `No, it's "${op(e)}".`) },
  enqueue: { label: "Join at the rear", why: "New items wait behind everyone already in the queue.", explain: (e) => `Enqueue ${(e.vars.vals?.value as number[])[num(e, "k")]}. Queue (front → rear): ${list(arr(e, "queue"))}.`, langNotes: { java: "`offer` adds at the rear." } },
  "is-dequeue": { label: "Is it dequeue?", why: "dequeue removes the front item.", explain: (e) => (result(e) ? "Yes, dequeue." : "No, so it's front.") },
  dequeue: { label: "Leave from the front", why: "The item that has waited longest goes first. That's FIFO.", explain: (e) => `Dequeued ${arr(e, "out").at(-1)}. Queue: ${list(arr(e, "queue"))}.`, langNotes: { java: "`poll` removes from the front.", python: "`popleft()` removes from the front in O(1)." } },
  front: { label: "Look at the front", why: "See who's next without removing them.", explain: (e) => `The front is ${arr(e, "out").at(-1)}.` },
  return: { label: "Return the results", why: "Values produced by dequeue and front, in order.", explain: (e) => `out = ${list(arr(e, "out"))}.` },
};

export const queueOps: Approach<OpsInput> = {
  id: "queue",
  label: "Queue (FIFO)",
  summary: "Enqueue at the rear, dequeue from the front: first in, first out.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(1) per op", average: "O(1) per op", worst: "O(1) per op", space: "O(n)", why: "With a deque (Java ArrayDeque, Python deque) both ends are O(1). JavaScript's array shift() is O(n), which only matters for big queues." },
  run: traceQueueOps,
};
