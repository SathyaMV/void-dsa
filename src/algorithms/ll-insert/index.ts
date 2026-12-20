import { parseSource } from "../../engine/source";
import { finalStat, firstSince, forText, num, result, val } from "../kit";
import type { Approach, StepDef } from "../types";
import type { ListInput2 } from "../problems/linked";
import { traceListInsert } from "./trace";
import javascript from "./code/insertAt.js?raw";
import java from "./code/ListInsert.java?raw";
import python from "./code/insert_at.py?raw";

const node = (e: Parameters<StepDef<ListInput2>["explain"]>[0], name: string) => String(val(e, name));

const steps: Record<string, StepDef<ListInput2>> = {
  enter: { label: "Start", why: "Inserting into a linked list only rewires two pointers; nothing is shifted. The cost is walking to the right spot.", explain: (e) => `Insert ${num(e, "value")} at position ${num(e, "index")}.` },
  create: { label: "Create the new node", why: "The new node exists on its own until we link it in.", explain: (e) => `node = ${node(e, "node")}, with next = null.`, langNotes: { javascript: "`new ListNode(value)` calls the constructor.", python: "Calling the class `ListNode(value)` creates an object; there's no `new` keyword." } },
  "check-head": { label: "Inserting at the front?", why: "Position 0 is special: there's no node before it, and the new node becomes the head.", explain: (e) => (result(e) ? "Yes, index is 0." : `No, index is ${num(e, "index")}.`) },
  "link-head": { label: "Point the new node at the old head", why: "The old list hangs off the new node.", explain: () => "node.next = head." },
  "return-new-head": { label: "Return the new head", why: "The caller must use the returned head, because the first node changed.", explain: (e) => `Return ${node(e, "node")} as the new head.` },
  "init-prev": { label: "Start walking", why: "We need the node just BEFORE the insert position, because that's the one whose next pointer changes.", explain: (e) => `prev = ${node(e, "prev")}.` },
  "walk-loop": { label: "Not there yet?", why: "Move prev forward index - 1 times.", explain: (e, { lang, events }) => forText(lang, { v: "i", value: num(e, "i"), first: firstSince(e, events, "init-prev"), holds: result(e), cond: `${num(e, "i")} < ${num(e, "index") - 1}`, range: "range(index - 1)" }) },
  walk: { label: "Hop forward", why: "Follow the next pointer.", explain: (e) => `prev = ${node(e, "prev")}.` },
  "link-next": { label: "Point the new node at prev's successor", why: "Do this FIRST: if we changed prev.next first, we'd lose the rest of the list.", explain: () => "node.next = prev.next." },
  "link-prev": { label: "Point prev at the new node", why: "Now the new node is part of the chain.", explain: (e) => `prev.next = ${node(e, "node")}. The list is one longer.` },
  "return-head": { label: "Return the head", why: "The head didn't change.", explain: () => "Return head." },
};

export const listInsert: Approach<ListInput2> = {
  id: "insert",
  label: "Insert at Position",
  summary: "Walk to the node before the position, then rewire two next pointers.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(1)", average: "O(n)", worst: "O(n)", space: "O(1)", why: "Inserting at the head is O(1). Elsewhere we walk up to n nodes to find the spot; the rewiring itself is O(1), unlike an array's shifting." },
  metric: finalStat("Hops"),
  run: traceListInsert,
};
