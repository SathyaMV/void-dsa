import { parseSource } from "../../engine/source";
import { arr, finalStat, firstSince, forText, list, num, result, stat } from "../kit";
import type { Approach, StepDef } from "../types";
import type { SubsetInput } from "../problems/recursion";
import { traceSubsets } from "./trace";
import javascript from "./code/subsets.js?raw";
import java from "./code/Subsets.java?raw";
import python from "./code/subsets.py?raw";

const steps: Record<string, StepDef<SubsetInput>> = {
  enter: { label: "All subsets by backtracking", why: "Backtracking builds solutions step by step: choose an option, explore everything that follows, then undo the choice and try the next one.", explain: (e) => `Find every subset of ${list(arr(e, "nums"))}.` },
  "init-result": { label: "Collect subsets", why: "Every subset found is copied here.", explain: () => "result = []." },
  "init-path": { label: "The current partial subset", why: "path is shared by all calls; choices are pushed and popped.", explain: () => "path = []." },
  call: { label: "Start exploring", why: "Begin with no choices made.", explain: () => "backtrack(nums, 0, path, result)." },
  return: { label: "Return all subsets", why: `n numbers have 2ⁿ subsets.`, explain: (e) => `${stat(e, "Subsets")} subsets.` },
  "bt-enter": { label: "Explore from this state", why: "Each call represents one node of the decision tree: a partial subset.", explain: (e) => `path = ${list(arr(e, "path"))}; next choices start at index ${num(e, "start")}.` },
  record: { label: "Record the current subset", why: "Every node of the tree is a valid subset. Copy it, because path will keep changing.", explain: (e) => `Add ${list(arr(e, "path"))}. That makes ${stat(e, "Subsets")} so far.`, langNotes: { javascript: "`[...path]` makes a copy.", java: "`new ArrayList<>(path)` makes a copy.", python: "`path[:]` makes a copy." } },
  loop: { label: "Next candidate", why: "Only consider numbers after start, so each subset is generated once ({1,2} but never {2,1}).", explain: (e, { lang, events }) => forText(lang, { v: "i", value: num(e, "i"), first: firstSince(e, events, "record"), holds: result(e), cond: `${num(e, "i")} < ${arr(e, "nums").length}`, range: "range(start, len(nums))" }) },
  choose: { label: "Choose it", why: "Add nums[i] to the path.", explain: (e) => `path = ${list(arr(e, "path"))}.` },
  explore: { label: "Explore deeper", why: "Recursively extend this choice with later numbers.", explain: (e) => `Call backtrack with start = ${num(e, "i") + 1}.` },
  undo: { label: "Undo the choice", why: "The \"back\" in backtracking: remove the last choice so the next candidate starts from the same state.", explain: (e) => `path = ${list(arr(e, "path"))}.`, langNotes: { java: "`remove(int index)` removes by position." } },
};

export const subsets: Approach<SubsetInput> = {
  id: "backtracking",
  label: "Backtracking",
  summary: "Choose a number, explore all subsets that extend the choice, then undo it and try the next number.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(n · 2ⁿ)", average: "O(n · 2ⁿ)", worst: "O(n · 2ⁿ)", space: "O(n) + output", why: "There are 2ⁿ subsets and copying each takes up to n steps. The recursion is at most n deep." },
  metric: finalStat("Calls"),
  run: traceSubsets,
};
