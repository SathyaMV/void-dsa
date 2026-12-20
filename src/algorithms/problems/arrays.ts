import { randInt } from "../kit";
import type { InputSchema, ParseResult } from "../types";
import { isSortedAscending, parseIntList, parseIntValue } from "./searching";

const listErr = (raw: string, min: number, max: number, lo = -99, hi = 99): { values: number[] } | { error: string } => {
  const r = parseIntList(raw);
  if ("error" in r) return r;
  if (r.values.length < min || r.values.length > max) return { error: `Use ${min} to ${max} numbers.` };
  if (r.values.some((x) => x < lo || x > hi)) return { error: `Keep numbers between ${lo} and ${hi}.` };
  return r;
};

// ------------------------------------------------------------ Two Sum
export interface PairInput {
  readonly arr: readonly number[];
  readonly target: number;
}

const randomPair = (size: number, rand: () => number, sorted: boolean): PairInput => {
  const n = Math.max(2, size);
  let arr = Array.from({ length: n }, () => randInt(rand, 1, 30));
  if (sorted) arr = [...arr].sort((a, b) => a - b);
  let target: number;
  if (rand() < 0.75) {
    const i = randInt(rand, 0, n - 2);
    const j = randInt(rand, i + 1, n - 1);
    target = (arr[i] as number) + (arr[j] as number);
  } else target = randInt(rand, 2, 61);
  return { arr, target };
};

const pairSchema = (sorted: boolean, placeholder: string): InputSchema<PairInput> => ({
  fields: [
    { key: "arr", label: "Array", placeholder, hint: `2 to 12 numbers between -99 and 99${sorted ? ", sorted from smallest to largest" : ""}.` },
    { key: "target", label: "Target sum", placeholder: "9" },
  ],
  toRaw: (i) => ({ arr: i.arr.join(", "), target: String(i.target) }),
  parse: (raw): ParseResult<PairInput> => {
    const a = listErr(raw.arr ?? "", 2, 12);
    const t = parseIntValue(raw.target ?? "");
    const errors: Record<string, string> = {};
    if ("error" in a) errors.arr = a.error;
    else if (sorted && !isSortedAscending(a.values)) errors.arr = "This technique needs the array sorted from smallest to largest.";
    if ("error" in t) errors.target = t.error;
    if (Object.keys(errors).length || "error" in a || "error" in t) return { ok: false, errors };
    return { ok: true, input: { arr: a.values, target: t.value } };
  },
  random: (size, rand = Math.random) => randomPair(size, rand, sorted),
  sizeRange: [2, 12],
  sizeLabel: "array length",
});

export const twoSumSchema = pairSchema(false, "2, 7, 11, 15");
export const pairSumSchema = pairSchema(true, "1, 3, 4, 6, 8, 11");

// ------------------------------------------------------------ Window
export interface WindowInput {
  readonly arr: readonly number[];
  readonly k: number;
}

export const windowSchema: InputSchema<WindowInput> = {
  fields: [
    { key: "arr", label: "Array (e.g. daily sales)", placeholder: "2, 1, 5, 1, 3, 2", hint: "1 to 12 numbers from 0 to 99." },
    { key: "k", label: "Window size k", placeholder: "3" },
  ],
  toRaw: (i) => ({ arr: i.arr.join(", "), k: String(i.k) }),
  parse: (raw) => {
    const a = listErr(raw.arr ?? "", 1, 12, 0, 99);
    const k = parseIntValue(raw.k ?? "");
    const errors: Record<string, string> = {};
    if ("error" in a) errors.arr = a.error;
    if ("error" in k) errors.k = k.error;
    else if (!("error" in a) && (k.value < 1 || k.value > a.values.length)) errors.k = `k must be between 1 and ${a.values.length} (the array length).`;
    if (Object.keys(errors).length || "error" in a || "error" in k) return { ok: false, errors };
    return { ok: true, input: { arr: a.values, k: k.value } };
  },
  random: (size, rand = Math.random) => {
    const n = Math.max(1, size);
    return { arr: Array.from({ length: n }, () => randInt(rand, 0, 20)), k: randInt(rand, 1, Math.min(4, n)) };
  },
  sizeRange: [1, 12],
  sizeLabel: "array length",
};

// ------------------------------------------------------------ Range sums
export interface RangeInput {
  readonly arr: readonly number[];
  readonly queries: readonly (readonly [number, number])[];
}

export const rangeSchema: InputSchema<RangeInput> = {
  fields: [
    { key: "arr", label: "Array", placeholder: "3, 1, 4, 1, 5, 9, 2", hint: "1 to 10 numbers between -99 and 99." },
    { key: "queries", label: "Queries (from-to, inclusive)", placeholder: "0-3, 2-5, 4-4", hint: "Up to 5 ranges of indexes." },
  ],
  toRaw: (i) => ({ arr: i.arr.join(", "), queries: i.queries.map(([l, r]) => `${l}-${r}`).join(", ") }),
  parse: (raw) => {
    const a = listErr(raw.arr ?? "", 1, 10);
    const errors: Record<string, string> = {};
    if ("error" in a) errors.arr = a.error;
    const parts = (raw.queries ?? "").split(/[,;]+/).map((s) => s.trim()).filter(Boolean);
    const queries: [number, number][] = [];
    if (parts.length === 0 || parts.length > 5) errors.queries = "Give 1 to 5 queries like 0-3.";
    for (const p of parts) {
      const m = /^(\d+)\s*-\s*(\d+)$/.exec(p);
      if (!m) {
        errors.queries = `"${p}" should look like 2-5.`;
        break;
      }
      const l = Number(m[1]), r = Number(m[2]);
      const n = "error" in a ? Infinity : a.values.length;
      if (l > r || r >= n) {
        errors.queries = `"${p}" must satisfy from ≤ to < ${n === Infinity ? "length" : n}.`;
        break;
      }
      queries.push([l, r]);
    }
    if (Object.keys(errors).length || "error" in a) return { ok: false, errors };
    return { ok: true, input: { arr: a.values, queries } };
  },
  random: (size, rand = Math.random) => {
    const n = Math.max(1, Math.min(10, size));
    const arr = Array.from({ length: n }, () => randInt(rand, -9, 20));
    const queries = Array.from({ length: randInt(rand, 1, 4) }, () => {
      const l = randInt(rand, 0, n - 1);
      return [l, randInt(rand, l, n - 1)] as [number, number];
    });
    return { arr, queries };
  },
  sizeRange: [1, 10],
  sizeLabel: "array length",
};

// ------------------------------------------------------------ Duplicates
export interface ListInput {
  readonly arr: readonly number[];
}

export const dupSchema: InputSchema<ListInput> = {
  fields: [{ key: "arr", label: "Array", placeholder: "4, 1, 7, 3, 1, 9", hint: "1 to 12 numbers between -99 and 99." }],
  toRaw: (i) => ({ arr: i.arr.join(", ") }),
  parse: (raw) => {
    const a = listErr(raw.arr ?? "", 1, 12);
    return "error" in a ? { ok: false, errors: { arr: a.error } } : { ok: true, input: { arr: a.values } };
  },
  random: (size, rand = Math.random) => {
    const n = Math.max(1, size);
    const arr = Array.from({ length: n }, () => randInt(rand, 1, 40));
    if (n > 1 && rand() < 0.5) arr[randInt(rand, 1, n - 1)] = arr[randInt(rand, 0, n - 2)] as number;
    return { arr };
  },
  sizeRange: [1, 12],
  sizeLabel: "array length",
};

// ------------------------------------------------------------ Strings
export interface StringInput {
  readonly s: string;
}

export const palindromeSchema: InputSchema<StringInput> = {
  fields: [{ key: "s", label: "Word", placeholder: "racecar", hint: "1 to 16 lowercase letters a–z." }],
  toRaw: (i) => ({ s: i.s }),
  parse: (raw) => {
    const s = (raw.s ?? "").trim();
    if (!/^[a-z]{1,16}$/.test(s)) return { ok: false, errors: { s: "Use 1 to 16 lowercase letters (a–z), no spaces." } };
    return { ok: true, input: { s } };
  },
  random: (size, rand = Math.random) => {
    const n = Math.max(1, Math.min(16, size));
    const letters = "abcdefghijklmnopqrstuvwxyz";
    const half = Array.from({ length: Math.ceil(n / 2) }, () => letters[randInt(rand, 0, 5)] as string);
    const pal = [...half, ...half.slice(0, Math.floor(n / 2)).reverse()];
    if (rand() < 0.45 && n > 1) pal[randInt(rand, 0, n - 1)] = letters[randInt(rand, 6, 25)] as string;
    return { s: pal.join("") };
  },
  sizeRange: [1, 16],
  sizeLabel: "string length",
};

// ------------------------------------------------------------ Array operations
export interface ArrayOpInput {
  readonly arr: readonly number[];
  readonly index: number;
  readonly value: number;
}

export const arrayOpSchema: InputSchema<ArrayOpInput> = {
  fields: [
    { key: "arr", label: "Array", placeholder: "10, 20, 30, 40, 50", hint: "1 to 10 numbers between -99 and 99." },
    { key: "index", label: "Index (insert before / delete at)", placeholder: "2" },
    { key: "value", label: "Value to insert", placeholder: "25" },
  ],
  toRaw: (i) => ({ arr: i.arr.join(", "), index: String(i.index), value: String(i.value) }),
  parse: (raw) => {
    const a = listErr(raw.arr ?? "", 1, 10);
    const idx = parseIntValue(raw.index ?? "");
    const val = parseIntValue(raw.value ?? "");
    const errors: Record<string, string> = {};
    if ("error" in a) errors.arr = a.error;
    if ("error" in idx) errors.index = idx.error;
    else if (!("error" in a) && (idx.value < 0 || idx.value >= a.values.length)) errors.index = `Index must be between 0 and ${a.values.length - 1}.`;
    if ("error" in val) errors.value = val.error;
    if (Object.keys(errors).length || "error" in a || "error" in idx || "error" in val) return { ok: false, errors };
    return { ok: true, input: { arr: a.values, index: idx.value, value: val.value } };
  },
  random: (size, rand = Math.random) => {
    const n = Math.max(1, Math.min(10, size));
    return { arr: Array.from({ length: n }, (_, k) => (k + 1) * 10), index: randInt(rand, 0, n - 1), value: randInt(rand, 1, 99) };
  },
  sizeRange: [1, 10],
  sizeLabel: "array length",
};
