import { arrayDelete } from "./array-delete";
import { arrayInsert } from "./array-insert";
import { arrayReverse } from "./array-reverse";
import { bfs } from "./bfs";
import { binarySearch } from "./binary-search";
import { bstDelete } from "./bst-delete";
import { bstInorder } from "./bst-inorder";
import { bstInsert } from "./bst-insert";
import { bstSearch } from "./bst-search";
import { bubbleSort } from "./bubble-sort";
import { coinDp } from "./coin-dp";
import { coinGreedy } from "./coin-greedy";
import { dfs } from "./dfs";
import { dupBrute } from "./dup-brute";
import { factorialIterative } from "./factorial-iterative";
import { factorialRecursive } from "./factorial-recursive";
import { fibMemo } from "./fib-memo";
import { fibOptimized } from "./fib-optimized";
import { fibRecursive } from "./fib-recursive";
import { fibTabulation } from "./fib-tabulation";
import { hashBuckets } from "./hash-buckets";
import { hashSetDup } from "./hash-set";
import { heapExtract } from "./heap-extract";
import { heapInsert } from "./heap-insert";
import { insertionSort } from "./insertion-sort";
import { linearSearch } from "./linear-search";
import { listDelete } from "./ll-delete";
import { listInsert } from "./ll-insert";
import { listReverse } from "./ll-reverse";
import { listSearch } from "./ll-search";
import { mergeSort } from "./merge-sort";
import { pairSumTwoPointers } from "./pair-sum-two-pointers";
import { palindromeReverse } from "./palindrome-reverse";
import { palindromeTwoPointers } from "./palindrome-two-pointers";
import { prefixSum } from "./prefix-sum";
import { arrayOpSchema, dupSchema, pairSumSchema, palindromeSchema, rangeSchema, twoSumSchema, windowSchema } from "./problems/arrays";
import { bracketSchema, queueOpsSchema, stackOpsSchema, wordsSchema } from "./problems/collections";
import { linkedSchema } from "./problems/linked";
import { coinSchema, factorialSchema, fibSchema, subsetSchema } from "./problems/recursion";
import { searchInputSchema } from "./problems/searching";
import { sortInputSchema } from "./problems/sorting";
import { bstSchema, graphSchema, heapSchema, trieSchema } from "./problems/trees";
import { queueOps } from "./queue-ops";
import { quickSort } from "./quick-sort";
import { rangeBrute } from "./range-brute";
import { selectionSort } from "./selection-sort";
import { slidingWindow } from "./sliding-window";
import { stackOps } from "./stack-ops";
import { subsets } from "./subsets";
import { trieInsert } from "./trie-insert";
import { trieSearch } from "./trie-search";
import { twoSumBrute } from "./two-sum-brute";
import { twoSumHash } from "./two-sum-hash";
import type { AnyProblem } from "./types";
import { validParens } from "./valid-parens";
import { windowBrute } from "./window-brute";

/** Every problem with working visualizations. Approaches of one problem share the same input. */
export const PROBLEMS: readonly AnyProblem[] = [
  { id: "searching", title: "Search an Array", description: "Find the index of a target value, or report that it's missing.", defaultInput: { arr: [2, 5, 8, 12, 16, 23, 38, 56, 72, 91], target: 23 }, input: searchInputSchema, approaches: [linearSearch, binarySearch], comparison: "Linear search works on any array but may look at every element. Binary search needs a sorted array and halves the search space with each comparison: 1,000,000 elements take about 20 comparisons instead of up to 1,000,000." },
  { id: "sorting", title: "Sort an Array", description: "Arrange numbers from smallest to largest.", defaultInput: { arr: [38, 27, 43, 3, 9, 82, 10] }, input: sortInputSchema, approaches: [bubbleSort, selectionSort, insertionSort, mergeSort, quickSort], comparison: "Bubble, selection and insertion sort are simple O(n²) sorts that work in place; insertion sort shines on nearly sorted data. Merge sort is always O(n log n) but needs O(n) extra memory. Quick sort is usually the fastest in practice, O(n log n) on average, but O(n²) with consistently bad pivots." },
  { id: "two-sum", title: "Two Sum", description: "Find two different positions whose values add up to a target.", defaultInput: { arr: [2, 7, 11, 15], target: 9 }, input: twoSumSchema, approaches: [twoSumBrute, twoSumHash], comparison: "Brute force checks every pair: O(n²) time, no extra memory. The hash map remembers what it has seen, so each number needs one O(1) lookup: O(n) time, at the cost of O(n) memory." },
  { id: "pair-sum", title: "Pair Sum in a Sorted Array", description: "Find two values in a sorted array that add up to a target.", defaultInput: { arr: [1, 3, 4, 6, 8, 11], target: 10 }, input: pairSumSchema, approaches: [twoSumBrute, pairSumTwoPointers], comparison: "When the array is sorted, two pointers find a pair in one O(n) pass with O(1) memory: each step safely rules out one value. Brute force ignores the order and is O(n²)." },
  { id: "max-window", title: "Max Sum of k Consecutive Values", description: "Find the largest total of any k values in a row.", defaultInput: { arr: [2, 1, 5, 1, 3, 2], k: 3 }, input: windowSchema, approaches: [windowBrute, slidingWindow], comparison: "Brute force re-adds every window: about n·k additions. The sliding window reuses the previous sum and only adjusts its two ends: about n additions, whatever k is." },
  { id: "range-sum", title: "Range Sum Queries", description: "Answer several \"sum of arr[l..r]\" questions.", defaultInput: { arr: [3, 1, 4, 1, 5, 9, 2], queries: [[0, 3], [2, 5], [4, 4]] }, input: rangeSchema, approaches: [rangeBrute, prefixSum], comparison: "Brute force pays up to n additions per query. A prefix-sum array costs n additions once, then every query is a single subtraction. With many queries, prefix sums win by a wide margin." },
  { id: "contains-duplicate", title: "Contains Duplicate", description: "Does any value appear more than once?", defaultInput: { arr: [4, 1, 7, 3, 1, 9] }, input: dupSchema, approaches: [dupBrute, hashSetDup], comparison: "Comparing every pair is O(n²) with no memory. A hash set remembers seen values: O(n) time and O(n) memory." },
  { id: "palindrome", title: "Valid Palindrome", description: "Does a word read the same forwards and backwards?", defaultInput: { s: "racecar" }, input: palindromeSchema, approaches: [palindromeReverse, palindromeTwoPointers], comparison: "Both are O(n) time, but reversing builds a full O(n) copy and always processes every character. Two pointers use O(1) memory and stop at the first mismatch." },
  { id: "array-ops", title: "Array Operations", description: "Insert, delete and reverse inside an array.", defaultInput: { arr: [10, 20, 30, 40, 50], index: 2, value: 25 }, input: arrayOpSchema, approaches: [arrayInsert, arrayDelete, arrayReverse], comparison: "Arrays give O(1) access by index, but inserting or deleting in the middle shifts every later element: O(n). Compare with a linked list, where the rewiring is O(1) once you're at the right node." },
  { id: "linked-list", title: "Linked List Operations", description: "Search, insert, delete and reverse a singly linked list.", defaultInput: { values: [4, 8, 15, 16, 23], value: 15, index: 2 }, input: linkedSchema, approaches: [listSearch, listInsert, listDelete, listReverse], comparison: "Linked lists trade fast index access (O(n) to reach position k) for cheap structural changes: once you hold the right node, inserting or deleting is one or two pointer updates." },
  { id: "stack", title: "Stack Operations", description: "Push, pop and peek: last in, first out.", defaultInput: { ops: ["push", "push", "pop", "push", "peek", "pop"], vals: [3, 5, 0, 7, 0, 0] }, input: stackOpsSchema, approaches: [stackOps] },
  { id: "valid-parentheses", title: "Valid Parentheses", description: "Is every bracket closed in the right order?", defaultInput: { s: "{[()()]}" }, input: bracketSchema, approaches: [validParens] },
  { id: "queue", title: "Queue Operations", description: "Enqueue, dequeue and front: first in, first out.", defaultInput: { ops: ["enqueue", "enqueue", "dequeue", "enqueue", "front", "dequeue"], vals: [3, 5, 0, 7, 0, 0] }, input: queueOpsSchema, approaches: [queueOps] },
  { id: "hash-map", title: "Hash Map: Word Count", description: "Count words with a hand-built hash table that shows hashing, buckets and collisions.", defaultInput: { words: ["cat", "dog", "cat", "bird", "dog", "cat"], size: 5 }, input: wordsSchema, approaches: [hashBuckets] },
  { id: "bst", title: "Binary Search Tree", description: "Insert, search, traverse and delete in a BST.", defaultInput: { values: [50, 30, 70, 20, 40, 60, 80], key: 40 }, input: bstSchema, approaches: [bstInsert, bstSearch, bstInorder, bstDelete], comparison: "All BST operations follow paths from the root, so their cost is the tree's height: about log n when balanced, n when values were inserted in sorted order (try 10, 20, 30, 40, 50)." },
  { id: "heap", title: "Min-Heap", description: "Insert with sift-up; extract the minimum with sift-down.", defaultInput: { values: [40, 20, 50, 10, 30, 5] }, input: heapSchema, approaches: [heapInsert, heapExtract], comparison: "Both operations move a value along one root-to-leaf path, so they cost O(log n). Extracting every value is heap sort: O(n log n)." },
  { id: "graph-traversal", title: "Graph Traversal", description: "Visit every vertex reachable from a start vertex.", defaultInput: { edges: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5]], start: 0 }, input: graphSchema, approaches: [bfs, dfs], comparison: "Both visit every reachable vertex in O(V + E). BFS (queue) explores in rings of increasing distance, which finds shortest paths in unweighted graphs. DFS (stack) dives deep first, which suits cycle detection, topological order and maze solving." },
  { id: "trie", title: "Trie (Prefix Tree)", description: "Store words letter by letter; search by walking the letters.", defaultInput: { words: ["car", "cat", "care", "dog", "do"], query: "care" }, input: trieSchema, approaches: [trieInsert, trieSearch] },
  { id: "factorial", title: "Factorial", description: "n! = 1 × 2 × … × n, with a loop or with recursion.", defaultInput: { n: 5 }, input: factorialSchema, approaches: [factorialIterative, factorialRecursive], comparison: "Both do n - 1 multiplications. Recursion is often closer to the mathematical definition, but every pending call sits on the call stack (O(n) memory, and a stack overflow for very large n). The loop uses O(1) memory." },
  { id: "fibonacci", title: "Fibonacci", description: "fib(n) = fib(n - 1) + fib(n - 2), four ways.", defaultInput: { n: 6 }, input: fibSchema, approaches: [fibRecursive, fibMemo, fibTabulation, fibOptimized], comparison: "Plain recursion recomputes the same subproblems: O(2ⁿ). Memoization caches them top-down and tabulation fills a table bottom-up, both O(n). The space-optimized loop keeps only the last two values: O(n) time, O(1) memory." },
  { id: "coin-change", title: "Coin Change (fewest coins)", description: "Pay an amount with as few coins as possible.", defaultInput: { coins: [1, 3, 4], amount: 6 }, input: coinSchema, approaches: [coinGreedy, coinDp], comparison: "Greedy takes the biggest coin each time. It's fast, but with coins 1, 3, 4 and amount 6 it picks 4 + 1 + 1 (3 coins) while the best is 3 + 3 (2 coins). Dynamic programming tries every option for every smaller amount, so it always finds the minimum." },
  { id: "subsets", title: "Generate All Subsets", description: "List every subset of a set of numbers.", defaultInput: { nums: [1, 2, 3] }, input: subsetSchema, approaches: [subsets] },
];

export const findProblem = (id: string): AnyProblem | undefined => PROBLEMS.find((p) => p.id === id);
