import { parseSource } from "../../engine/source";
import { finalStat, num, result, val } from "../kit";
import type { Approach, StepDef } from "../types";
import type { ListInput2 } from "../problems/linked";
import { traceListDelete } from "./trace";
import javascript from "./code/deleteValue.js?raw";
import java from "./code/ListDelete.java?raw";
import python from "./code/delete_value.py?raw";

const steps: Record<string, StepDef<ListInput2>> = {
  enter: { label: "Start", why: "To delete a node we make the node before it skip over it.", explain: (e) => `Delete the first node with value ${num(e, "target")}.` },
  "check-head": { label: "Is it the head?", why: "The head has no node before it, so it's handled separately.", explain: (e) => (result(e) ? "Yes, the head holds the target." : "No, look further.") },
  "return-next": { label: "Return the second node", why: "Skipping the head means the second node becomes the new head.", explain: () => "Return head.next as the new head." },
  "init-prev": { label: "Start at the head", why: "We look one node ahead (prev.next) so we still hold the node before the one to delete.", explain: (e) => `prev = ${String(val(e, "prev"))}.` },
  loop: { label: "Is there a next node?", why: "Stop when prev is the last node.", explain: (e) => (result(e) ? "prev.next exists; check it." : "prev is the last node: the value isn't in the list.") },
  check: { label: "Is the next node the target?", why: "Peeking ahead lets us unlink it from prev.", explain: (e) => (result(e) ? `prev.next holds ${num(e, "target")}.` : "Not this one.") },
  unlink: { label: "Skip over it", why: "prev now points past the deleted node, which drops out of the chain. (Its memory is reclaimed by garbage collection.)", explain: () => "prev.next = prev.next.next." },
  "return-head": { label: "Return the head", why: "The head is unchanged.", explain: () => "Return head." },
  advance: { label: "Move forward", why: "Check the next pair.", explain: (e) => `prev = ${String(val(e, "prev"))}.` },
  "return-unchanged": { label: "Nothing deleted", why: "The value wasn't found.", explain: () => "Return head unchanged." },
};

export const listDelete: Approach<ListInput2> = {
  id: "delete",
  label: "Delete Value",
  summary: "Find the node before the target and point it past the target.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(1)", average: "O(n)", worst: "O(n)", space: "O(1)", why: "Finding the node can take n hops; unlinking it is one pointer change." },
  metric: finalStat("Hops"),
  run: traceListDelete,
};
