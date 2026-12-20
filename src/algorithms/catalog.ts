import { binarySearch } from "./binary-search";
import { searchInputSchema, type SearchInput } from "./problems/searching";
import type { AnyProblem, CategoryId, Problem } from "./types";

export const searching: Problem<SearchInput> = {
  id: "searching",
  title: "Searching",
  category: "algorithms",
  description: "Find the position of a target value in an array, or report that it isn't there.",
  defaultInput: { arr: [2, 5, 8, 12, 16, 23, 38, 56, 72, 91], target: 23 },
  input: searchInputSchema,
  approaches: [binarySearch],
};

/** Every problem with a working visualization. */
export const PROBLEMS: readonly AnyProblem[] = [searching];

export const findProblem = (id: string): AnyProblem | undefined => PROBLEMS.find((p) => p.id === id);

/**
 * The learning map. `problemId` links a topic to a working visualization;
 * topics without one are listed as planned so the roadmap is visible but never faked.
 */
export interface Topic {
  readonly title: string;
  readonly problemId?: string;
  readonly approachId?: string;
}

export const CATEGORIES: readonly { id: CategoryId; title: string; topics: readonly Topic[] }[] = [
  {
    id: "foundations",
    title: "Foundations",
    topics: [{ title: "Time Complexity" }, { title: "Space Complexity" }, { title: "Big O Notation" }, { title: "Recursion" }, { title: "Iteration" }],
  },
  {
    id: "data-structures",
    title: "Data Structures",
    topics: ["Arrays", "Strings", "Linked Lists", "Stacks", "Queues", "Hash Maps", "Sets", "Trees", "Binary Search Trees", "Heaps", "Graphs", "Tries"].map((title) => ({ title })),
  },
  {
    id: "algorithms",
    title: "Algorithms",
    topics: [
      { title: "Linear Search" },
      { title: "Binary Search", problemId: "searching", approachId: "binary-search" },
      ...["Bubble Sort", "Selection Sort", "Insertion Sort", "Merge Sort", "Quick Sort", "BFS", "DFS"].map((title) => ({ title })),
    ],
  },
  {
    id: "techniques",
    title: "Problem-Solving Techniques",
    topics: ["Two Pointers", "Sliding Window", "Prefix Sum", "Hashing", "Backtracking", "Greedy Algorithms", "Dynamic Programming"].map((title) => ({ title })),
  },
];
