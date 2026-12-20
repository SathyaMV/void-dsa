import { parseSource } from "../../engine/source";
import { arr, finalStat, firstSince, forText, list, num, result } from "../kit";
import type { Approach, StepDef } from "../types";
import type { GraphInput } from "../problems/trees";
import { traceDfs } from "./trace";
import javascript from "./code/dfs.js?raw";
import java from "./code/Dfs.java?raw";
import python from "./code/dfs.py?raw";

const steps: Record<string, StepDef<GraphInput>> = {
  enter: { label: "Depth-first search", why: "DFS dives as deep as possible along one path before backing up. A stack (last in, first out) produces that order.", explain: (e) => `Explore from vertex ${num(e, "start")}.` },
  "init-visited": { label: "Nothing visited yet", why: "visited records explored vertices.", explain: () => "visited = {}." },
  "init-stack": { label: "Push the start", why: "The stack holds vertices to explore; the most recently pushed comes out first.", explain: (e) => `stack = [${num(e, "start")}].` },
  "init-order": { label: "Visit order", why: "Record the exploration order.", explain: () => "order = []." },
  loop: { label: "Anything on the stack?", why: "An empty stack means everything reachable has been explored.", explain: (e) => (result(e) ? `${arr(e, "stack").length} on the stack.` : "The stack is empty: done.") },
  pop: { label: "Take the newest", why: "Last in, first out: continue from the most recently discovered vertex, which takes us deeper.", explain: (e) => `node = ${num(e, "node")}.` },
  "check-visited": { label: "Already explored?", why: "A vertex can be pushed several times (from different neighbours) before we get to it.", explain: (e) => (result(e) ? `${num(e, "node")} was already visited.` : `${num(e, "node")} is new.`) },
  skip: { label: "Skip it", why: "`continue` jumps straight to the next loop check.", explain: () => "Skip this duplicate." },
  mark: { label: "Mark visited", why: "Never explore it again.", explain: (e) => `visited now includes ${num(e, "node")}.` },
  visit: { label: "Visit it", why: "Record the exploration order.", explain: (e) => `order = ${list(arr(e, "order"))}.` },
  neighbors: { label: "Next neighbour (backwards)", why: "We push neighbours in reverse, so the smallest is on top and gets explored first.", explain: (e, { lang, events }) => forText(lang, { v: "k", value: num(e, "k"), first: firstSince(e, events, "visit"), holds: result(e), cond: `${num(e, "k")} >= 0`, range: "range(len(graph[node]) - 1, -1, -1)", step: "k--" }) },
  pick: { label: "Read the neighbour", why: "nb is the k-th neighbour.", explain: (e) => `nb = ${num(e, "nb")}.` },
  check: { label: "Not visited yet?", why: "Only push vertices that still need exploring.", explain: (e) => (result(e) ? `${num(e, "nb")} still needs exploring.` : `${num(e, "nb")} is already visited.`) },
  push: { label: "Push it", why: "It goes on top, so it's explored next: that's the \"dive deeper\" behaviour.", explain: (e) => `stack = ${list(arr(e, "stack"))}.` },
  return: { label: "Return the order", why: "Each branch is followed to its end before moving to the next.", explain: (e) => `${list(arr(e, "order"))}.` },
};

export const dfs: Approach<GraphInput> = {
  id: "dfs",
  label: "DFS (stack)",
  summary: "Explore as deep as possible first, using a stack to remember where to come back to.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(V + E)", average: "O(V + E)", worst: "O(V + E)", space: "O(V + E)", why: "Each vertex is explored once and each edge is checked from both ends. This stack version can push a vertex once per edge, so the stack can hold up to E entries." },
  metric: finalStat("Edge checks", "edge checks"),
  run: traceDfs,
};
