import { traceArrayDelete } from "../../../src/algorithms/array-delete/trace";
import { traceArrayInsert } from "../../../src/algorithms/array-insert/trace";
import { traceArrayReverse } from "../../../src/algorithms/array-reverse/trace";
import { traceDupBrute } from "../../../src/algorithms/dup-brute/trace";
import { traceHashSet } from "../../../src/algorithms/hash-set/trace";
import { tracePairSum } from "../../../src/algorithms/pair-sum-two-pointers/trace";
import { tracePalindromeReverse } from "../../../src/algorithms/palindrome-reverse/trace";
import { tracePalindromeTwoPointers } from "../../../src/algorithms/palindrome-two-pointers/trace";
import { tracePrefixSum } from "../../../src/algorithms/prefix-sum/trace";
import { arrayOpSchema, dupSchema, palindromeSchema, pairSumSchema, rangeSchema, twoSumSchema, windowSchema, type ArrayOpInput, type ListInput, type PairInput, type RangeInput, type StringInput, type WindowInput } from "../../../src/algorithms/problems/arrays";
import { traceRangeBrute } from "../../../src/algorithms/range-brute/trace";
import { traceSlidingWindow } from "../../../src/algorithms/sliding-window/trace";
import { traceTwoSumBrute } from "../../../src/algorithms/two-sum-brute/trace";
import { traceTwoSumHash } from "../../../src/algorithms/two-sum-hash/trace";
import { traceWindowBrute } from "../../../src/algorithms/window-brute/trace";
import type { ParityTarget } from "../types";
import { makeCases } from "./util";

const dir = (d: string) => `src/algorithms/${d}/code`;
const pairCases = makeCases<PairInput>(twoSumSchema, [{ arr: [3, 3], target: 6 }, { arr: [1, 2], target: 9 }, { arr: [2, 7, 11, 15], target: 9 }, { arr: [5, 5, 5], target: 10 }]);
const sortedPairCases = makeCases<PairInput>(pairSumSchema, [{ arr: [1, 2], target: 3 }, { arr: [1, 2], target: 9 }, { arr: [-4, -1, 0, 3, 8], target: -1 }]);
const windowCases = makeCases<WindowInput>(windowSchema, [{ arr: [5], k: 1 }, { arr: [1, 2, 3], k: 3 }, { arr: [0, 0, 0], k: 2 }]);
const rangeCases = makeCases<RangeInput>(rangeSchema, [{ arr: [7], queries: [[0, 0]] }, { arr: [3, -1, 4], queries: [[0, 2], [1, 1], [2, 2]] }]);
const dupCases = makeCases<ListInput>(dupSchema, [{ arr: [1] }, { arr: [2, 2] }, { arr: [1, 2, 3] }]);
const palCases = makeCases<StringInput>(palindromeSchema, [{ s: "a" }, { s: "ab" }, { s: "aa" }, { s: "racecar" }, { s: "abca" }]);
const opCases = makeCases<ArrayOpInput>(arrayOpSchema, [{ arr: [5], index: 0, value: 1 }, { arr: [1, 2, 3], index: 2, value: 9 }, { arr: [1, 2, 3], index: 0, value: 0 }]);

export const arrayTargets: ParityTarget<any>[] = [
  {
    name: "Two Sum · Brute Force", dir: dir("two-sum-brute"), files: { javascript: "twoSum.js", python: "two_sum.py", java: "TwoSum.java" }, cases: pairCases, trace: traceTwoSumBrute,
    js: { exports: ["twoSum"], call: (m, i: PairInput) => m.twoSum(i.arr, i.target) }, py: { call: `mod.two_sum(inp["arr"], inp["target"])` }, java: { call: `TwoSum.twoSum(J.ints(J.get(in, "arr")), J.i(J.get(in, "target")))` },
  },
  {
    name: "Two Sum · Hash Map", dir: dir("two-sum-hash"), files: { javascript: "twoSum.js", python: "two_sum.py", java: "TwoSum.java" }, cases: pairCases, trace: traceTwoSumHash,
    js: { exports: ["twoSum"], call: (m, i: PairInput) => m.twoSum(i.arr, i.target) }, py: { call: `mod.two_sum(inp["arr"], inp["target"])` }, java: { call: `TwoSum.twoSum(J.ints(J.get(in, "arr")), J.i(J.get(in, "target")))` },
  },
  {
    name: "Pair Sum · Two Pointers", dir: dir("pair-sum-two-pointers"), files: { javascript: "pairSum.js", python: "pair_sum.py", java: "PairSum.java" }, cases: sortedPairCases, trace: tracePairSum,
    js: { exports: ["pairSum"], call: (m, i: PairInput) => m.pairSum(i.arr, i.target) }, py: { call: `mod.pair_sum(inp["arr"], inp["target"])` }, java: { call: `PairSum.pairSum(J.ints(J.get(in, "arr")), J.i(J.get(in, "target")))` },
  },
  ...[["Window · Brute Force", "window-brute", traceWindowBrute], ["Window · Sliding Window", "sliding-window", traceSlidingWindow]].map(([name, d, trace]) => ({
    name: name as string, dir: dir(d as string), files: { javascript: "maxWindowSum.js", python: "max_window_sum.py", java: "MaxWindowSum.java" }, cases: windowCases, trace: trace as (i: WindowInput) => ReturnType<typeof traceSlidingWindow>,
    js: { exports: ["maxWindowSum"], call: (m: any, i: WindowInput) => m.maxWindowSum(i.arr, i.k) }, py: { call: `mod.max_window_sum(inp["arr"], inp["k"])` }, java: { call: `MaxWindowSum.maxWindowSum(J.ints(J.get(in, "arr")), J.i(J.get(in, "k")))` },
  })),
  ...[["Range Sums · Brute Force", "range-brute", traceRangeBrute], ["Range Sums · Prefix Sum", "prefix-sum", tracePrefixSum]].map(([name, d, trace]) => ({
    name: name as string, dir: dir(d as string), files: { javascript: "rangeSums.js", python: "range_sums.py", java: "RangeSums.java" }, cases: rangeCases, trace: trace as (i: RangeInput) => ReturnType<typeof tracePrefixSum>,
    js: { exports: ["rangeSums"], call: (m: any, i: RangeInput) => m.rangeSums(i.arr, i.queries) }, py: { call: `mod.range_sums(inp["arr"], inp["queries"])` }, java: { call: `RangeSums.rangeSums(J.ints(J.get(in, "arr")), J.intss(J.get(in, "queries")))` },
  })),
  ...[["Contains Duplicate · Brute Force", "dup-brute", traceDupBrute], ["Contains Duplicate · Hash Set", "hash-set", traceHashSet]].map(([name, d, trace]) => ({
    name: name as string, dir: dir(d as string), files: { javascript: "containsDuplicate.js", python: "contains_duplicate.py", java: "ContainsDuplicate.java" }, cases: dupCases, trace: trace as (i: ListInput) => ReturnType<typeof traceHashSet>,
    js: { exports: ["containsDuplicate"], call: (m: any, i: ListInput) => m.containsDuplicate(i.arr) }, py: { call: `mod.contains_duplicate(inp["arr"])` }, java: { call: `ContainsDuplicate.containsDuplicate(J.ints(J.get(in, "arr")))` },
  })),
  ...[["Palindrome · Reverse", "palindrome-reverse", tracePalindromeReverse], ["Palindrome · Two Pointers", "palindrome-two-pointers", tracePalindromeTwoPointers]].map(([name, d, trace]) => ({
    name: name as string, dir: dir(d as string), files: { javascript: "isPalindrome.js", python: "is_palindrome.py", java: "IsPalindrome.java" }, cases: palCases, trace: trace as (i: StringInput) => ReturnType<typeof tracePalindromeReverse>,
    js: { exports: ["isPalindrome"], call: (m: any, i: StringInput) => m.isPalindrome(i.s) }, py: { call: `mod.is_palindrome(inp["s"])` }, java: { call: `IsPalindrome.isPalindrome(J.s(J.get(in, "s")))` },
  })),
  {
    name: "Array · Insert", dir: dir("array-insert"), files: { javascript: "insertAt.js", python: "insert_at.py", java: "InsertAt.java" }, cases: opCases, trace: traceArrayInsert,
    js: { exports: ["insertAt"], call: (m, i: ArrayOpInput) => m.insertAt([...i.arr], i.index, i.value) }, py: { call: `mod.insert_at(inp["arr"], inp["index"], inp["value"])` }, java: { call: `InsertAt.insertAt(J.list(J.get(in, "arr")), J.i(J.get(in, "index")), J.i(J.get(in, "value")))` },
  },
  {
    name: "Array · Delete", dir: dir("array-delete"), files: { javascript: "deleteAt.js", python: "delete_at.py", java: "DeleteAt.java" }, cases: opCases, trace: traceArrayDelete,
    js: { exports: ["deleteAt"], call: (m, i: ArrayOpInput) => m.deleteAt([...i.arr], i.index) }, py: { call: `mod.delete_at(inp["arr"], inp["index"])` }, java: { call: `DeleteAt.deleteAt(J.list(J.get(in, "arr")), J.i(J.get(in, "index")))` },
  },
  {
    name: "Array · Reverse", dir: dir("array-reverse"), files: { javascript: "reverse.js", python: "reverse.py", java: "Reverse.java" }, cases: opCases, trace: traceArrayReverse,
    js: { exports: ["reverse"], call: (m, i: ArrayOpInput) => m.reverse([...i.arr]) }, py: { call: `mod.reverse(inp["arr"])` }, java: { call: `Reverse.reverse(J.ints(J.get(in, "arr")))` },
  },
];
