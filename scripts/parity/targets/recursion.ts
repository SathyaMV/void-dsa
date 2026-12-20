import { traceCoinDp } from "../../../src/algorithms/coin-dp/trace";
import { traceCoinGreedy } from "../../../src/algorithms/coin-greedy/trace";
import { traceFactorialIterative } from "../../../src/algorithms/factorial-iterative/trace";
import { traceFactorialRecursive } from "../../../src/algorithms/factorial-recursive/trace";
import { traceFibMemo } from "../../../src/algorithms/fib-memo/trace";
import { traceFibOptimized } from "../../../src/algorithms/fib-optimized/trace";
import { traceFibRecursive } from "../../../src/algorithms/fib-recursive/trace";
import { traceFibTabulation } from "../../../src/algorithms/fib-tabulation/trace";
import { coinSchema, subsetSchema, type CoinInput, type NInput, type SubsetInput } from "../../../src/algorithms/problems/recursion";
import { traceSubsets } from "../../../src/algorithms/subsets/trace";
import type { ParityTarget } from "../types";
import { makeCases } from "./util";

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, k) => ({ n: a + k }));
const coinCases = makeCases<CoinInput>(coinSchema, [{ coins: [1, 3, 4], amount: 6 }, { coins: [2], amount: 3 }, { coins: [5, 10], amount: 20 }, { coins: [7], amount: 1 }]);
const subsetCases = makeCases<SubsetInput>(subsetSchema, [{ nums: [1] }, { nums: [1, 2, 3] }, { nums: [4, 3, 2, 1] }], 20);

const nTarget = (name: string, dir: string, js: string, py: string, java: string, fn: string, pyFn: string, cls: string, cases: NInput[], trace: (i: NInput) => ReturnType<typeof traceFibMemo>): ParityTarget<NInput> => ({
  name, dir: `src/algorithms/${dir}/code`, files: { javascript: js, python: py, java }, cases, trace,
  js: { exports: [fn], call: (m, i) => m[fn](i.n) }, py: { call: `mod.${pyFn}(inp["n"])` }, java: { call: `${cls}.${fn}(J.i(J.get(in, "n")))` },
});

export const recursionTargets: ParityTarget<any>[] = [
  nTarget("Factorial · Iteration", "factorial-iterative", "factorial.js", "factorial.py", "Factorial.java", "factorial", "factorial", "Factorial", range(0, 10), traceFactorialIterative),
  nTarget("Factorial · Recursion", "factorial-recursive", "factorial.js", "factorial.py", "Factorial.java", "factorial", "factorial", "Factorial", range(0, 10), traceFactorialRecursive),
  nTarget("Fibonacci · Recursion", "fib-recursive", "fib.js", "fib.py", "Fib.java", "fib", "fib", "Fib", range(0, 7), traceFibRecursive),
  nTarget("Fibonacci · Memoization", "fib-memo", "fibMemo.js", "fib_memo.py", "FibMemo.java", "fibMemo", "fib_memo", "FibMemo", range(0, 15), traceFibMemo),
  nTarget("Fibonacci · Tabulation", "fib-tabulation", "fib.js", "fib.py", "Fib.java", "fib", "fib", "Fib", range(0, 20), traceFibTabulation),
  nTarget("Fibonacci · Space Optimized", "fib-optimized", "fib.js", "fib.py", "Fib.java", "fib", "fib", "Fib", range(0, 20), traceFibOptimized),
  ...[["Coin Change · Greedy", "coin-greedy", traceCoinGreedy], ["Coin Change · DP", "coin-dp", traceCoinDp]].map(([name, d, trace]) => ({
    name: name as string, dir: `src/algorithms/${d}/code`, files: { javascript: "minCoins.js", python: "min_coins.py", java: "MinCoins.java" }, cases: coinCases, trace: trace as (i: CoinInput) => ReturnType<typeof traceCoinDp>,
    js: { exports: ["minCoins"], call: (m: any, i: CoinInput) => m.minCoins([...i.coins], i.amount) }, py: { call: `mod.min_coins(inp["coins"], inp["amount"])` }, java: { call: `MinCoins.minCoins(J.ints(J.get(in, "coins")), J.i(J.get(in, "amount")))` },
  })),
  {
    name: "Subsets · Backtracking", dir: "src/algorithms/subsets/code", files: { javascript: "subsets.js", python: "subsets.py", java: "Subsets.java" }, cases: subsetCases, trace: traceSubsets,
    js: { exports: ["subsets"], call: (m, i: SubsetInput) => m.subsets(i.nums) }, py: { call: `mod.subsets(inp["nums"])` }, java: { call: `Subsets.subsets(J.ints(J.get(in, "nums")))` },
  },
];
