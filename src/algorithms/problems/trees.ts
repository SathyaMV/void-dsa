import { randInt } from "../kit";
import type { InputSchema } from "../types";
import { parseIntList, parseIntValue } from "./searching";

export interface BstInput {
  readonly values: readonly number[];
  /** Search / delete key. */
  readonly key: number;
}

export const bstSchema: InputSchema<BstInput> = {
  fields: [
    { key: "values", label: "Insert order", placeholder: "50, 30, 70, 20, 40, 60, 80", hint: "1 to 10 numbers between 0 and 99. The first becomes the root." },
    { key: "key", label: "Key (search / delete)", placeholder: "40" },
  ],
  toRaw: (i) => ({ values: i.values.join(", "), key: String(i.key) }),
  parse: (raw) => {
    const v = parseIntList(raw.values ?? "");
    const k = parseIntValue(raw.key ?? "");
    const errors: Record<string, string> = {};
    if ("error" in v) errors.values = v.error;
    else if (v.values.length > 10) errors.values = "Use at most 10 values so the tree fits.";
    else if (v.values.some((x) => x < 0 || x > 99)) errors.values = "Keep values between 0 and 99.";
    if ("error" in k) errors.key = k.error;
    if (Object.keys(errors).length || "error" in v || "error" in k) return { ok: false, errors };
    return { ok: true, input: { values: v.values, key: k.value } };
  },
  random: (n, rand = Math.random) => {
    const count = Math.max(1, Math.min(10, n));
    const set = new Set<number>();
    while (set.size < count) set.add(randInt(rand, 1, 99));
    const values = [...set];
    return { values, key: rand() < 0.7 ? (values[randInt(rand, 0, count - 1)] as number) : randInt(rand, 1, 99) };
  },
  sizeRange: [1, 10],
  sizeLabel: "nodes",
};

export interface HeapInput {
  readonly values: readonly number[];
}

export const heapSchema: InputSchema<HeapInput> = {
  fields: [{ key: "values", label: "Values", placeholder: "40, 20, 50, 10, 30, 5", hint: "1 to 10 numbers between 0 and 99." }],
  toRaw: (i) => ({ values: i.values.join(", ") }),
  parse: (raw) => {
    const v = parseIntList(raw.values ?? "");
    if ("error" in v) return { ok: false, errors: { values: v.error } };
    if (v.values.length > 10) return { ok: false, errors: { values: "Use at most 10 values." } };
    if (v.values.some((x) => x < 0 || x > 99)) return { ok: false, errors: { values: "Keep values between 0 and 99." } };
    return { ok: true, input: { values: v.values } };
  },
  random: (n, rand = Math.random) => ({ values: Array.from({ length: Math.max(1, Math.min(10, n)) }, () => randInt(rand, 1, 99)) }),
  sizeRange: [1, 10],
  sizeLabel: "values",
};

export interface GraphInput {
  readonly edges: readonly (readonly [number, number])[];
  readonly start: number;
}

export function adjacency(edges: GraphInput["edges"]): number[][] {
  const n = Math.max(0, ...edges.flat()) + 1;
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of edges) {
    if (!adj[a]!.includes(b)) adj[a]!.push(b);
    if (!adj[b]!.includes(a)) adj[b]!.push(a);
  }
  for (const l of adj) l.sort((x, y) => x - y);
  return adj;
}

export const graphSchema: InputSchema<GraphInput> = {
  fields: [
    { key: "edges", label: "Edges (undirected)", placeholder: "0-1, 0-2, 1-3, 2-4, 3-5, 4-5", hint: "Vertices are numbered 0 to 7." },
    { key: "start", label: "Start vertex", placeholder: "0" },
  ],
  toRaw: (i) => ({ edges: i.edges.map(([a, b]) => `${a}-${b}`).join(", "), start: String(i.start) }),
  parse: (raw) => {
    const parts = (raw.edges ?? "").split(/[,;]+/).map((p) => p.trim()).filter(Boolean);
    const errors: Record<string, string> = {};
    const edges: [number, number][] = [];
    if (parts.length === 0 || parts.length > 14) errors.edges = "Give 1 to 14 edges like 0-1.";
    for (const p of parts) {
      const m = /^(\d)\s*-\s*(\d)$/.exec(p);
      if (!m) {
        errors.edges = `"${p}" should look like 2-5 (vertices 0 to 7).`;
        break;
      }
      const a = Number(m[1]), b = Number(m[2]);
      if (a > 7 || b > 7 || a === b) {
        errors.edges = `"${p}": vertices must be 0 to 7 and different.`;
        break;
      }
      edges.push([a, b]);
    }
    const s = parseIntValue(raw.start ?? "");
    if ("error" in s) errors.start = s.error;
    else if (!errors.edges && !edges.flat().includes(s.value)) errors.start = "The start vertex must appear in some edge.";
    if (Object.keys(errors).length || "error" in s) return { ok: false, errors };
    return { ok: true, input: { edges, start: s.value } };
  },
  random: (n, rand = Math.random) => {
    const v = Math.max(2, Math.min(8, n));
    const edges: [number, number][] = [];
    for (let k = 1; k < v; k++) edges.push([randInt(rand, 0, k - 1), k]);
    for (let k = 0; k < Math.floor(v / 2); k++) {
      const a = randInt(rand, 0, v - 1), b = randInt(rand, 0, v - 1);
      if (a !== b && !edges.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) edges.push([a, b]);
    }
    return { edges, start: randInt(rand, 0, v - 1) };
  },
  sizeRange: [2, 8],
  sizeLabel: "vertices",
};

export interface TrieInput {
  readonly words: readonly string[];
  readonly query: string;
}

export const trieSchema: InputSchema<TrieInput> = {
  fields: [
    { key: "words", label: "Words to insert", placeholder: "car, cat, care, dog, do", hint: "1 to 6 words of 1 to 6 lowercase letters." },
    { key: "query", label: "Word to search", placeholder: "care" },
  ],
  toRaw: (i) => ({ words: i.words.join(", "), query: i.query }),
  parse: (raw) => {
    const words = (raw.words ?? "").split(/[,\s]+/).map((w) => w.trim().toLowerCase()).filter(Boolean);
    const q = (raw.query ?? "").trim().toLowerCase();
    const errors: Record<string, string> = {};
    if (words.length < 1 || words.length > 6 || !words.every((w) => /^[a-z]{1,6}$/.test(w))) errors.words = "Use 1 to 6 words of 1 to 6 lowercase letters.";
    if (!/^[a-z]{1,6}$/.test(q)) errors.query = "Use 1 to 6 lowercase letters.";
    return Object.keys(errors).length ? { ok: false, errors } : { ok: true, input: { words, query: q } };
  },
  random: (n, rand = Math.random) => {
    const pool = ["car", "cat", "care", "cart", "dog", "do", "dot", "bat", "ban", "band"];
    const words = Array.from({ length: Math.max(1, Math.min(6, n)) }, () => pool[randInt(rand, 0, pool.length - 1)] as string);
    const query = rand() < 0.6 ? (words[randInt(rand, 0, words.length - 1)] as string) : (pool[randInt(rand, 0, pool.length - 1)] as string);
    return { words, query };
  },
  sizeRange: [1, 6],
  sizeLabel: "words",
};
