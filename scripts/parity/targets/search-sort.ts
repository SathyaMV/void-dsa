import { traceBinarySearch } from "../../../src/algorithms/binary-search/trace";
import { traceBubbleSort } from "../../../src/algorithms/bubble-sort/trace";
import { traceInsertionSort } from "../../../src/algorithms/insertion-sort/trace";
import { traceLinearSearch } from "../../../src/algorithms/linear-search/trace";
import { traceMergeSort } from "../../../src/algorithms/merge-sort/trace";
import { searchInputSchema, type SearchInput } from "../../../src/algorithms/problems/searching";
import { sortInputSchema, type SortInput } from "../../../src/algorithms/problems/sorting";
import { traceQuickSort } from "../../../src/algorithms/quick-sort/trace";
import { traceSelectionSort } from "../../../src/algorithms/selection-sort/trace";
import type { ParityTarget } from "../types";
import { makeCases } from "./util";

const searchCases = makeCases<SearchInput>(searchInputSchema, [
  { arr: [5], target: 5 },
  { arr: [5], target: 1 },
  { arr: [1, 1, 1, 1], target: 1 },
  { arr: [-9, -3, 0, 4], target: -9 },
]);
const sortCases = makeCases<SortInput>(sortInputSchema, [{ arr: [1, 2] }, { arr: [2, 1] }, { arr: [5, 4, 3, 2, 1] }, { arr: [1, 2, 3, 4, 5] }, { arr: [7, 7, 7] }, { arr: [3, 1, 3, 1, 2] }]);

const search = (name: string, dir: string, js: string, py: string, java: string, javaCls: string, trace: (i: SearchInput) => ReturnType<typeof traceLinearSearch>): ParityTarget<SearchInput> => ({
  name,
  dir: `src/algorithms/${dir}/code`,
  files: { javascript: js, python: py, java },
  cases: searchCases,
  trace,
  js: { exports: [js.replace(".js", "")], call: (m, i) => m[js.replace(".js", "")](i.arr, i.target) },
  py: { call: `mod.${py.replace(".py", "")}(inp["arr"], inp["target"])` },
  java: { call: `${javaCls}.${js.replace(".js", "")}(J.ints(J.get(in, "arr")), J.i(J.get(in, "target")))` },
});

const sort = (name: string, dir: string, fn: string, py: string, cls: string, trace: (i: SortInput) => ReturnType<typeof traceBubbleSort>): ParityTarget<SortInput> => ({
  name,
  dir: `src/algorithms/${dir}/code`,
  files: { javascript: `${fn}.js`, python: `${py}.py`, java: `${cls}.java` },
  cases: sortCases,
  trace,
  js: { exports: [fn], call: (m, i) => m[fn]([...i.arr]) },
  py: { call: `mod.${py}(inp["arr"])` },
  java: { call: `${cls}.${fn}(J.ints(J.get(in, "arr")))` },
});

export const searchSortTargets: ParityTarget<any>[] = [
  search("Linear Search", "linear-search", "linearSearch.js", "linear_search.py", "LinearSearch.java", "LinearSearch", traceLinearSearch),
  search("Binary Search", "binary-search", "binarySearch.js", "binary_search.py", "BinarySearch.java", "BinarySearch", (i) => traceBinarySearch({ ...i, arr: [...i.arr].sort((a, b) => a - b) })),
  sort("Bubble Sort", "bubble-sort", "bubbleSort", "bubble_sort", "BubbleSort", traceBubbleSort),
  sort("Selection Sort", "selection-sort", "selectionSort", "selection_sort", "SelectionSort", traceSelectionSort),
  sort("Insertion Sort", "insertion-sort", "insertionSort", "insertion_sort", "InsertionSort", traceInsertionSort),
  sort("Merge Sort", "merge-sort", "mergeSort", "merge_sort", "MergeSort", traceMergeSort),
  sort("Quick Sort", "quick-sort", "quickSort", "quick_sort", "QuickSort", traceQuickSort),
];
