import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { arrayStruct, assign, checkOp, cmpOp, ret, vars } from "../kit";
import { buildMinHeap, heapStructures, type HeapEl } from "../heap";
import type { HeapInput } from "../problems/trees";

export function traceHeapExtract({ values }: HeapInput): Trace {
  const r = new Recorder();
  const start = buildMinHeap(values);
  const h: HeapEl[] = start.map((v, k) => ({ id: `e${k}`, v }));
  let out: number[] | undefined;
  let last: number | undefined, lastEnded = false;
  let i: number | undefined, iEnded = false;
  let l: number | undefined, rr: number | undefined, smallest: number | undefined, innerEnded = false, smallestDeclared = false;
  let swaps = 0, comparisons = 0;
  const snap = (stepId: string, o: Op[], focus: string[], tones: Record<number, CellTone> = {}) => {
    const extra = [];
    if (!innerEnded && smallestDeclared && smallest !== undefined && smallest !== i && smallest < h.length) extra.push({ name: "smallest", index: smallest });
    r.step(stepId, {
      vars: vars({
        heap: [h.map((e) => e.v), "list<int>"],
        out: [out ? [...out] : undefined, "list<int>"],
        last: [last, "int", { ended: lastEnded }],
        i: [i, "int", { ended: iEnded }],
        l: [l, "int", { ended: innerEnded }],
        r: [rr, "int", { ended: innerEnded }],
        smallest: [smallest, "int", smallestDeclared ? { ended: innerEnded } : { absentIn: ["javascript", "java"] }],
      }),
      ops: o,
      focus,
      viz: {
        structures: [...heapStructures(h, { tones, ...(i !== undefined && !iEnded && i < h.length ? { i } : {}), extra }), arrayStruct({ id: "out", label: "out (sorted)", values: out ? [...out] : [], emptyText: out ? "empty" : "not created yet" })],
        badges: last !== undefined && !lastEnded ? [{ label: "last", value: last, tone: "muted" }] : [],
        stats: [{ label: "Comparisons", value: comparisons }, { label: "Swaps", value: swaps }, { label: "Size", value: h.length }],
      },
    });
  };
  r.call("extractAll", { heap: [...start] });
  snap("enter", [{ type: "call", fn: "extractAll" }], []);
  out = [];
  snap("init-out", assign("out"), ["array:out"]);
  for (;;) {
    const has = h.length > 0;
    if (last !== undefined) lastEnded = true;
    if (i !== undefined) iEnded = true;
    if (l !== undefined) innerEnded = true;
    snap("loop", [checkOp(`${h.length} > 0`, has)], []);
    if (!has) break;
    out.push((h[0] as HeapEl).v);
    snap("take-min", assign("out"), [`heap[0]`, `out[${out.length - 1}]`], { 0: "found" });
    const popped = h.pop() as HeapEl;
    last = popped.v;
    lastEnded = false;
    snap("pop-last", assign("last"), ["badge:last"], { 0: "found" });
    const nonEmpty = h.length > 0;
    snap("check-empty", [checkOp(`${h.length} > 0`, nonEmpty)], []);
    if (!nonEmpty) continue;
    h[0] = { id: popped.id, v: last };
    snap("move-last", assign("heap"), ["heap[0]"], { 0: "new" });
    i = 0;
    iEnded = false;
    snap("init-i", assign("i"), ["pointer:i"]);
    for (;;) {
      const hasChild = 2 * i + 1 < h.length;
      if (l !== undefined) innerEnded = true;
      snap("down-loop", [checkOp(`${2 * i + 1} < ${h.length}`, hasChild)], ["pointer:i"]);
      if (!hasChild) break;
      l = 2 * i + 1;
      rr = 2 * i + 2;
      smallestDeclared = false;
      innerEnded = false;
      snap("children", assign("l", "r"), [`heap[${l}]`, ...(rr < h.length ? [`heap[${rr}]`] : [])], { [l]: "compare", ...(rr < h.length ? { [rr]: "compare" } : {}) });
      smallest = i;
      smallestDeclared = true;
      snap("init-smallest", assign("smallest"), ["pointer:i"]);
      comparisons++;
      const lt = (h[l] as HeapEl).v < (h[smallest] as HeapEl).v;
      snap("check-left", [cmpOp((h[l] as HeapEl).v, "<", (h[smallest] as HeapEl).v, lt, "heap[l]", "heap[smallest]")], [`heap[${l}]`], { [l]: "compare", [smallest]: "compare" });
      if (lt) {
        smallest = l;
        snap("pick-left", assign("smallest"), ["pointer:smallest"]);
      }
      const hasR = rr < h.length;
      if (hasR) comparisons++;
      const rt = hasR && (h[rr] as HeapEl).v < (h[smallest] as HeapEl).v;
      snap("check-right", [checkOp(hasR ? `${rr} < ${h.length} && ${(h[rr] as HeapEl).v} < ${(h[smallest] as HeapEl).v}` : `${rr} < ${h.length}`, rt)], hasR ? [`heap[${rr}]`] : [], hasR ? { [rr]: "compare", [smallest]: "compare" } : {});
      if (rt) {
        smallest = rr;
        snap("pick-right", assign("smallest"), ["pointer:smallest"]);
      }
      const done = smallest === i;
      snap("check-done", [cmpOp(smallest, "==", i, done, "smallest", "i")], ["pointer:i"]);
      if (done) {
        snap("stop", [], ["pointer:i"], { [i]: "found" });
        break;
      }
      [h[i], h[smallest]] = [h[smallest] as HeapEl, h[i] as HeapEl];
      swaps++;
      snap("swap", [{ type: "swap", i, j: smallest }], [`heap[${i}]`, `heap[${smallest}]`], { [i]: "swap", [smallest]: "swap" });
      i = smallest;
      snap("move-down", assign("i"), ["pointer:i"]);
    }
  }
  snap("return", [ret([...out])], ["array:out"]);
  r.ret();
  return r.finish([...out]);
}
