import { parseSource } from "../../engine/source";
import type { Approach } from "../types";
import { isSortedAscending, type SearchInput } from "../problems/searching";
import { binarySearchSteps } from "./explain";
import { traceBinarySearch } from "./trace";
import javascript from "./code/binarySearch.js?raw";
import java from "./code/BinarySearch.java?raw";
import python from "./code/binary_search.py?raw";

export const binarySearch: Approach<SearchInput> = {
  id: "binary-search",
  label: "Binary Search",
  summary: "Repeatedly check the middle of a sorted array and discard the half that can't contain the target.",
  sources: {
    javascript: parseSource(javascript),
    java: parseSource(java),
    python: parseSource(python),
  },
  steps: binarySearchSteps,
  complexity: {
    best: "O(1)",
    average: "O(log n)",
    worst: "O(log n)",
    space: "O(1)",
    why: "Each pass through the loop halves the search space: n → n/2 → n/4 → … → 1. The number of halvings is about log₂(n), so 1,000,000 elements need only ~20 passes. The best case is O(1) when the first middle is the target. Only three index variables are used regardless of n, so extra space is O(1).",
  },
  complexityNote: (trace) => {
    const n = (trace.events[0]?.vars.arr?.value as readonly number[] | undefined)?.length ?? 0;
    if (n === 0) return null;
    const max = Math.floor(Math.log2(n)) + 1;
    const used = trace.events.filter((e) => e.stepId === "compute-mid").length;
    return `Your input: n = ${n}, so at most ⌊log₂ ${n}⌋ + 1 = ${max} passes through the loop. This run used ${used}.`;
  },
  run: traceBinarySearch,
  precondition: (input) => (isSortedAscending(input.arr) ? null : "Binary search needs the array sorted from smallest to largest."),
  fix: { label: "Sort the array", apply: (input) => ({ ...input, arr: [...input.arr].sort((a, b) => a - b) }) },
};
