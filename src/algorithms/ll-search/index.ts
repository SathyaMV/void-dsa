import { parseSource } from "../../engine/source";
import { finalStat, num, result, val } from "../kit";
import type { Approach, StepDef } from "../types";
import type { ListInput2 } from "../problems/linked";
import { traceListSearch } from "./trace";
import javascript from "./code/search.js?raw";
import java from "./code/ListSearch.java?raw";
import python from "./code/search.py?raw";

const node = (e: Parameters<StepDef<ListInput2>["explain"]>[0], name: string) => String(val(e, name));

const steps: Record<string, StepDef<ListInput2>> = {
  enter: { label: "Start at the head", why: "A linked list has no indexes to jump to: the only way in is the head, following next pointers one node at a time.", explain: (e) => `Search for ${num(e, "target")} starting from ${node(e, "head")}.` },
  "init-curr": { label: "curr points at the head", why: "curr is our finger on the current node.", explain: (e) => `curr = ${node(e, "curr")}.` },
  "init-index": { label: "Count positions", why: "Lists don't store positions, so we count as we walk.", explain: () => "index = 0." },
  loop: { label: "Any node left?", why: "When curr becomes null, we've walked off the end of the list.", explain: (e) => (result(e) ? `curr is ${node(e, "curr")}, so there's a node to check.` : "curr is null: we've reached the end."), langNotes: { python: "Use `is not None` to compare with None." } },
  check: { label: "Is this the value?", why: "Compare the current node's value with the target.", explain: (e) => (result(e) ? `curr.val is ${num(e, "target")}. Found!` : `curr.val isn't ${num(e, "target")}.`) },
  "return-found": { label: "Return the position", why: "Report how many hops from the head.", explain: (e) => `Return ${num(e, "index")}.` },
  advance: { label: "Follow next", why: "Move to the next node by following the pointer.", explain: (e) => `curr = curr.next = ${node(e, "curr")}.` },
  "inc-index": { label: "Count the hop", why: "We're one position further along.", explain: (e) => `index = ${num(e, "index")}.`, langNotes: { python: "`+= 1` instead of `++`." } },
  "return-not-found": { label: "Not in the list", why: "We walked the whole list.", explain: () => "Return -1." },
};

export const listSearch: Approach<ListInput2> = {
  id: "search",
  label: "Traverse & Search",
  summary: "Walk from the head following next pointers until the value is found or the list ends.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(1)", average: "O(n)", worst: "O(n)", space: "O(1)", why: "Reaching position k takes k hops; there's no random access. Only one pointer is stored." },
  metric: finalStat("Nodes visited", "nodes visited"),
  run: traceListSearch,
};
