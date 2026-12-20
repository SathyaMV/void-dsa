import { parseSource } from "../../engine/source";
import { arr, firstSince, forText, list, num, result, returned } from "../kit";
import type { Approach, StepDef } from "../types";
import type { CoinInput } from "../problems/recursion";
import { traceCoinGreedy } from "./trace";
import javascript from "./code/minCoins.js?raw";
import java from "./code/MinCoins.java?raw";
import python from "./code/min_coins.py?raw";

const steps: Record<string, StepDef<CoinInput>> = {
  enter: { label: "Greedy coin change", why: "Greedy: at every step take the biggest coin that still fits. It's fast and works for coin systems like 1, 5, 10, 25, but not for every set of coins.", explain: (e) => `Make ${num(e, "amount")} from ${list(arr(e, "coins"))}.` },
  sort: { label: "Sort the coins", why: "We'll try them from largest to smallest.", explain: (e) => `ordered = ${list(arr(e, "ordered"))}.`, langNotes: { javascript: "`sort` needs a compare function for numbers; the default compares them as text.", java: "`clone()` copies the array so the caller's array isn't sorted.", python: "`sorted` returns a new sorted list." } },
  "init-count": { label: "No coins yet", why: "count is the number of coins used.", explain: () => "count = 0." },
  "init-remaining": { label: "Amount left to pay", why: "We subtract coins from this.", explain: (e) => `remaining = ${num(e, "remaining")}.` },
  loop: { label: "Next biggest coin", why: "Walk from the largest coin down.", explain: (e, { lang, events }) => forText(lang, { v: "k", value: num(e, "k"), first: firstSince(e, events, "init-remaining"), holds: result(e), cond: `${num(e, "k")} >= 0`, range: "range(len(ordered) - 1, -1, -1)", step: "k--" }) },
  fit: { label: "Does it fit?", why: "Take this coin as many times as possible. That's the greedy choice; it never reconsiders.", explain: (e) => { const c = arr(e, "ordered")[num(e, "k")]; return result(e) ? `${num(e, "remaining")} ≥ ${c}: take a ${c}.` : `${num(e, "remaining")} < ${c}: move to a smaller coin.`; } },
  take: { label: "Take the coin", why: "Pay part of the amount.", explain: (e) => `remaining = ${num(e, "remaining")}.` },
  count: { label: "Count it", why: "One more coin used.", explain: (e) => `count = ${num(e, "count")}.` },
  return: { label: "Return the count", why: "If something is left over, greedy failed to make the exact amount.", explain: (e) => (returned(e) === -1 ? `${num(e, "remaining")} is left that no coin can pay: return -1. (A different choice earlier might have worked.)` : `Used ${returned(e)} coins. That's not always the minimum: compare with the DP approach!`) },
};

export const coinGreedy: Approach<CoinInput> = {
  id: "greedy",
  label: "Greedy",
  summary: "Always take the largest coin that fits. Fast, but not always optimal (try coins 1, 3, 4 with amount 6).",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(k log k)", average: "O(k log k + amount)", worst: "O(k log k + amount)", space: "O(k)", why: "Sorting k coins costs k log k; then each coin taken reduces the amount, so at most amount + k loop checks. The sorted copy uses O(k) space." },
  run: traceCoinGreedy,
};
