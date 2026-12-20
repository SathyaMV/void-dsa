import type { CellTone, Structure } from "../engine/types";
import { arrayStruct } from "./kit";

/** Heap state: values plus stable element ids so swaps visibly move nodes in the tree. */
export interface HeapEl {
  id: string;
  v: number;
}

/** The heap drawn both ways: as the implicit tree and as the backing array. */
export function heapStructures(h: readonly HeapEl[], o: { tones?: Record<number, CellTone>; i?: number; extra?: { name: string; index: number }[] } = {}): Structure[] {
  const tones = o.tones ?? {};
  return [
    {
      kind: "tree",
      id: "tree",
      label: "heap as a tree (parent ≤ children)",
      layout: "binary",
      root: h[0]?.id ?? null,
      nodes: h.map((el, k) => ({ id: el.id, label: String(el.v), children: [h[2 * k + 1]?.id ?? null, h[2 * k + 2]?.id ?? null], sub: `[${k}]` })),
      tones: Object.fromEntries(Object.entries(tones).flatMap(([k, t]) => (h[Number(k)] ? [[h[Number(k)]!.id, t]] : []))),
      pointers: o.i !== undefined && h[o.i] ? [{ name: "i", target: h[o.i]!.id }] : [],
      emptyText: "empty heap",
    },
    arrayStruct({ id: "heap", label: "heap (array)", values: h.map((e) => e.v), ids: h.map((e) => e.id), tones, pointers: [...(o.i !== undefined && o.i < h.length ? [{ name: "i", index: o.i }] : []), ...(o.extra ?? [])], emptyText: "empty" }),
  ];
}

/** Min-heap built by repeated insertion, used to prepare the extract demo's input. */
export function buildMinHeap(values: readonly number[]): number[] {
  const h: number[] = [];
  for (const x of values) {
    h.push(x);
    let i = h.length - 1;
    while (i > 0) {
      const p = Math.floor((i - 1) / 2);
      if ((h[p] as number) <= (h[i] as number)) break;
      [h[p], h[i]] = [h[i] as number, h[p] as number];
      i = p;
    }
  }
  return h;
}
