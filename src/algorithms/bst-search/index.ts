import { parseSource } from "../../engine/source";
import { finalStat, num, result, val } from "../kit";
import type { Approach, StepDef } from "../types";
import type { BstInput } from "../problems/trees";
import { traceBstSearch } from "./trace";
import javascript from "./code/search.js?raw";
import java from "./code/BstSearch.java?raw";
import python from "./code/search.py?raw";

const cv = (e: Parameters<StepDef<BstInput>["explain"]>[0]) => String(val(e, "curr")).replace(/\D+/g, "");

const steps: Record<string, StepDef<BstInput>> = {
  enter: { label: "Search the tree", why: "In a BST, each comparison tells us which subtree could contain the target, so we follow a single path.", explain: (e) => `Look for ${num(e, "target")}.` },
  init: { label: "Start at the root", why: "Every search starts at the top.", explain: (e) => `curr = ${String(val(e, "curr"))}.` },
  loop: { label: "Still in the tree?", why: "Falling off (curr = null) means the target would have been here but isn't.", explain: (e) => (result(e) ? `curr = node ${cv(e)}.` : "curr is null: we fell off the tree.") },
  "check-equal": { label: "Is this the target?", why: "Check the current node first.", explain: (e) => (result(e) ? `${cv(e)} is the target!` : `${cv(e)} isn't ${num(e, "target")}.`) },
  "return-true": { label: "Found", why: "Stop as soon as it's found.", explain: () => "Return true." },
  "check-less": { label: "Left or right?", why: "Smaller values live in the left subtree, larger in the right; the other subtree can be skipped entirely.", explain: (e) => `${num(e, "target")} ${result(e) ? "<" : ">"} ${cv(e)}: go ${result(e) ? "left" : "right"}.` },
  "go-left": { label: "Go left", why: "Discard the right subtree.", explain: (e) => `curr = ${String(val(e, "curr"))}.` },
  "go-right": { label: "Go right", why: "Discard the left subtree.", explain: (e) => `curr = ${String(val(e, "curr"))}.` },
  "return-false": { label: "Not found", why: "We reached an empty spot.", explain: () => "Return false." },
};

export const bstSearch: Approach<BstInput> = {
  id: "search",
  label: "Search",
  summary: "Walk down from the root, going left for smaller targets and right for larger ones.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(1)", average: "O(log n)", worst: "O(n)", space: "O(1)", why: "One comparison per level: about log₂ n levels in a balanced tree, but n in a degenerate chain. The loop needs no extra memory." },
  metric: finalStat("Comparisons"),
  run: traceBstSearch,
};
