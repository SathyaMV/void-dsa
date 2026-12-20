import { parseSource } from "../../engine/source";
import { arr, finalStat, firstSince, forEachText, forText, list, num, result, returned } from "../kit";
import type { Approach, StepDef } from "../types";
import type { CoinInput } from "../problems/recursion";
import { traceCoinDp } from "./trace";
import javascript from "./code/minCoins.js?raw";
import java from "./code/MinCoins.java?raw";
import python from "./code/min_coins.py?raw";

const inf = (e: Parameters<StepDef<CoinInput>["explain"]>[0], x: number | undefined) => (x !== undefined && x > num(e, "amount") ? "∞" : String(x));

const steps: Record<string, StepDef<CoinInput>> = {
  enter: { label: "Dynamic programming", why: "Solve every smaller amount first: the best answer for amount a is 1 coin + the best answer for a - c, for the best coin c.", explain: (e) => `Make ${num(e, "amount")} from ${list(arr(e, "coins"))} with as few coins as possible.` },
  "init-dp": { label: "Fill the table with \"impossible\"", why: "amount + 1 coins is more than could ever be needed, so it works as infinity.", explain: (e) => `dp has ${num(e, "amount") + 1} slots, all ${num(e, "amount") + 1} (∞).`, langNotes: { java: "`Arrays.fill` sets every slot.", python: "`[x] * k` makes k copies of x." } },
  base: { label: "Amount 0 needs 0 coins", why: "The smallest subproblem, which every other answer builds on.", explain: () => "dp[0] = 0." },
  outer: { label: "Next amount", why: "Solve amounts 1, 2, … in order, so smaller answers are always ready.", explain: (e, { lang, events }) => forText(lang, { v: "a", value: num(e, "a"), first: firstSince(e, events, "base"), holds: result(e), cond: `${num(e, "a")} <= ${num(e, "amount")}`, range: "range(1, amount + 1)" }) },
  inner: { label: "Try each coin", why: "The last coin used for amount a could be any coin; try them all.", explain: (e) => forEachText({ v: "c", value: e.vars.c?.value, holds: result(e), source: "coins" }) },
  check: {
    label: "Does using this coin help?",
    why: "If coin c fits, we could pay a - c optimally (dp[a - c]) and add one coin.",
    explain: (e) => {
      const a = num(e, "a"), c = num(e, "c"), dp = arr(e, "dp");
      if (c > a) return `Coin ${c} is bigger than ${a}: skip it.`;
      return `dp[${a - c}] + 1 = ${inf(e, dp[a - c])}${dp[a - c]! > num(e, "amount") ? "" : ` + 1 = ${dp[a - c]! + 1}`} vs dp[${a}] = ${inf(e, dp[a])}: ${result(e) ? "better!" : "no improvement."}`;
    },
    langNotes: { python: "`and` stops early, so `dp[a - c]` (a negative index if c > a) is never read." },
  },
  update: { label: "Record the better answer", why: "Keep the fewest coins found for this amount.", explain: (e) => `dp[${num(e, "a")}] = ${arr(e, "dp")[num(e, "a")]}.` },
  return: { label: "Read the answer", why: "dp[amount] is the minimum; still ∞ means it can't be made.", explain: (e) => (returned(e) === -1 ? `dp[${num(e, "amount")}] is still ∞: impossible. Return -1.` : `The minimum is ${returned(e)} coins.`) },
};

export const coinDp: Approach<CoinInput> = {
  id: "dynamic-programming",
  label: "Dynamic Programming",
  summary: "Build a table of the fewest coins for every amount from 0 up; always finds the true minimum.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(amount × k)", average: "O(amount × k)", worst: "O(amount × k)", space: "O(amount)", why: "For each amount (up to `amount`) we try each of the k coins once. The table has amount + 1 entries." },
  metric: finalStat("Checks"),
  run: traceCoinDp,
};
