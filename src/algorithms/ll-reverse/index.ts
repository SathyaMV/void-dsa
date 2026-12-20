import { parseSource } from "../../engine/source";
import { finalStat, result, val } from "../kit";
import type { Approach, StepDef } from "../types";
import type { ListInput2 } from "../problems/linked";
import { traceListReverse } from "./trace";
import javascript from "./code/reverse.js?raw";
import java from "./code/ListReverse.java?raw";
import python from "./code/reverse.py?raw";

const node = (e: Parameters<StepDef<ListInput2>["explain"]>[0], name: string) => String(val(e, name));

const steps: Record<string, StepDef<ListInput2>> = {
  enter: { label: "Start", why: "Reverse the list in place by flipping every next pointer to point backwards.", explain: (e) => `Reverse the list starting at ${node(e, "head")}.` },
  "init-prev": { label: "Nothing behind us yet", why: "The first node will become the last, so its next must become null.", explain: () => "prev = null." },
  "init-curr": { label: "Start at the head", why: "curr is the node whose pointer we flip next.", explain: (e) => `curr = ${node(e, "curr")}.` },
  loop: { label: "Nodes left to flip?", why: "Stop when curr walks off the end.", explain: (e) => (result(e) ? `curr = ${node(e, "curr")}.` : "curr is null: every pointer is flipped.") },
  "save-next": { label: "Remember the rest of the list", why: "Flipping curr.next would lose our only link to the remaining nodes, so save it first.", explain: (e) => `nxt = ${node(e, "nxt")}.` },
  flip: { label: "Flip the pointer", why: "curr now points backwards, to the reversed part.", explain: (e) => `curr.next = prev = ${node(e, "prev")}.` },
  "move-prev": { label: "Grow the reversed part", why: "curr is now the front of the reversed part.", explain: (e) => `prev = ${node(e, "prev")}.` },
  "move-curr": { label: "Step forward", why: "Continue with the saved next node.", explain: (e) => `curr = ${node(e, "curr")}.` },
  return: { label: "Return the new head", why: "prev ends on the old tail, which is the new head.", explain: (e) => `Return ${node(e, "prev")}.` },
};

export const listReverse: Approach<ListInput2> = {
  id: "reverse",
  label: "Reverse (iterative)",
  summary: "Walk the list once, turning each next pointer around with three pointers: prev, curr and nxt.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(n)", average: "O(n)", worst: "O(n)", space: "O(1)", why: "Every node is visited once and its pointer flipped once. Only three pointers are stored." },
  metric: finalStat("Links flipped", "links flipped"),
  run: traceListReverse,
};
