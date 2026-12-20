import type { InputSchema, ParseResult } from "../types";

export interface SearchInput {
  readonly arr: readonly number[];
  readonly target: number;
}

export const MAX_ARRAY = 16;
const VALUE_LIMIT = 999;

export function parseIntList(text: string): { values: number[] } | { error: string } {
  const parts = text.split(/[\s,]+/).filter(Boolean);
  if (parts.length === 0) return { error: "Enter at least one number." };
  if (parts.length > MAX_ARRAY) return { error: `Use at most ${MAX_ARRAY} numbers so the visualization stays readable.` };
  const values: number[] = [];
  for (const p of parts) {
    if (!/^-?\d+$/.test(p)) return { error: `"${p}" is not a whole number.` };
    const n = Number(p);
    if (Math.abs(n) > VALUE_LIMIT) return { error: `Keep numbers between -${VALUE_LIMIT} and ${VALUE_LIMIT}.` };
    values.push(n);
  }
  return { values };
}

export function parseIntValue(text: string): { value: number } | { error: string } {
  const t = text.trim();
  if (!/^-?\d+$/.test(t)) return { error: "Enter a whole number." };
  const n = Number(t);
  if (Math.abs(n) > VALUE_LIMIT) return { error: `Keep it between -${VALUE_LIMIT} and ${VALUE_LIMIT}.` };
  return { value: n };
}

export const isSortedAscending = (a: readonly number[]): boolean => a.every((v, i) => i === 0 || (a[i - 1] as number) <= v);

/** Random sorted array of distinct values; the target is in the array about 2/3 of the time. */
export function randomSearchInput(size: number, rand: () => number = Math.random): SearchInput {
  const set = new Set<number>();
  while (set.size < size) set.add(Math.floor(rand() * 99) + 1);
  const arr = [...set].sort((a, b) => a - b);
  const present = rand() < 0.67;
  let target: number;
  if (present) target = arr[Math.floor(rand() * arr.length)] as number;
  else {
    do target = Math.floor(rand() * 99) + 1;
    while (set.has(target));
  }
  return { arr, target };
}

export const searchInputSchema: InputSchema<SearchInput> = {
  fields: [
    { key: "arr", label: "Array", placeholder: "2, 5, 8, 12, 16, 23, 38, 56", hint: `Up to ${MAX_ARRAY} whole numbers, separated by commas or spaces.` },
    { key: "target", label: "Target", placeholder: "23" },
  ],
  toRaw: (i) => ({ arr: i.arr.join(", "), target: String(i.target) }),
  parse: (raw): ParseResult<SearchInput> => {
    const errors: Record<string, string> = {};
    const arr = parseIntList(raw.arr ?? "");
    const target = parseIntValue(raw.target ?? "");
    if ("error" in arr) errors.arr = arr.error;
    if ("error" in target) errors.target = target.error;
    if ("error" in arr || "error" in target) return { ok: false, errors };
    return { ok: true, input: { arr: arr.values, target: target.value } };
  },
  random: (size) => randomSearchInput(size),
  sizeRange: [1, MAX_ARRAY],
};
