import { randInt } from "../kit";
import type { InputSchema } from "../types";
import { parseIntList, parseIntValue } from "./searching";

export interface NInput {
  readonly n: number;
}

export const nSchema = (max: number, hint: string): InputSchema<NInput> => ({
  fields: [{ key: "n", label: "n", placeholder: "5", hint }],
  toRaw: (i) => ({ n: String(i.n) }),
  parse: (raw) => {
    const v = parseIntValue(raw.n ?? "");
    if ("error" in v) return { ok: false, errors: { n: v.error } };
    if (v.value < 0 || v.value > max) return { ok: false, errors: { n: `Use a whole number from 0 to ${max}.` } };
    return { ok: true, input: { n: v.value } };
  },
  random: (size, rand = Math.random) => ({ n: Math.max(0, Math.min(max, size + (rand() < 0.5 ? 0 : 0))) }),
  sizeRange: [0, max],
  sizeLabel: "n",
});

export const factorialSchema = nSchema(10, "0 to 10 (10! = 3,628,800).");
export const fibSchema = nSchema(20, "0 to 20. Plain recursion is limited to n ≤ 7: try a bigger n with the other approaches.");

export interface CoinInput {
  readonly coins: readonly number[];
  readonly amount: number;
}

export const coinSchema: InputSchema<CoinInput> = {
  fields: [
    { key: "coins", label: "Coin values", placeholder: "1, 3, 4", hint: "1 to 4 different values from 1 to 25." },
    { key: "amount", label: "Amount", placeholder: "6", hint: "1 to 20." },
  ],
  toRaw: (i) => ({ coins: i.coins.join(", "), amount: String(i.amount) }),
  parse: (raw) => {
    const c = parseIntList(raw.coins ?? "");
    const a = parseIntValue(raw.amount ?? "");
    const errors: Record<string, string> = {};
    if ("error" in c) errors.coins = c.error;
    else if (c.values.length > 4 || new Set(c.values).size !== c.values.length || c.values.some((x) => x < 1 || x > 25)) errors.coins = "Use 1 to 4 different values from 1 to 25.";
    if ("error" in a) errors.amount = a.error;
    else if (a.value < 1 || a.value > 20) errors.amount = "Use an amount from 1 to 20.";
    if (Object.keys(errors).length || "error" in c || "error" in a) return { ok: false, errors };
    return { ok: true, input: { coins: c.values, amount: a.value } };
  },
  random: (size, rand = Math.random) => {
    const set = new Set<number>([1]);
    while (set.size < randInt(rand, 2, 4)) set.add(randInt(rand, 2, 12));
    let coins = [...set];
    if (rand() < 0.3) coins = coins.filter((x) => x !== 1).concat(randInt(rand, 13, 25));
    return { coins, amount: Math.max(1, Math.min(20, size)) };
  },
  sizeRange: [1, 20],
  sizeLabel: "amount",
};

export interface SubsetInput {
  readonly nums: readonly number[];
}

export const subsetSchema: InputSchema<SubsetInput> = {
  fields: [{ key: "nums", label: "Numbers", placeholder: "1, 2, 3", hint: "1 to 4 different numbers (2⁴ = 16 subsets)." }],
  toRaw: (i) => ({ nums: i.nums.join(", ") }),
  parse: (raw) => {
    const c = parseIntList(raw.nums ?? "");
    if ("error" in c) return { ok: false, errors: { nums: c.error } };
    if (c.values.length > 4 || new Set(c.values).size !== c.values.length) return { ok: false, errors: { nums: "Use 1 to 4 different numbers." } };
    return { ok: true, input: { nums: c.values } };
  },
  random: (size, rand = Math.random) => {
    const set = new Set<number>();
    while (set.size < Math.max(1, Math.min(4, size))) set.add(randInt(rand, 1, 9));
    return { nums: [...set] };
  },
  sizeRange: [1, 4],
  sizeLabel: "numbers",
};
