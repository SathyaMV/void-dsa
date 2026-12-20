import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { assign, checkOp, cmpOp, ret, vars } from "../kit";
import { heapStructures, type HeapEl } from "../heap";
import type { HeapInput } from "../problems/trees";

export function traceHeapInsert({ values }: HeapInput): Trace {
  const r = new Recorder();
  const h: HeapEl[] = [];
  let declared = false;
  let xIdx = -1, x: number | undefined, xEnded = false;
  let i: number | undefined, parent: number | undefined, bodyEnded = false, parentEnded = false;
  let swaps = 0, comparisons = 0;
  const snap = (stepId: string, o: Op[], focus: string[], tones: Record<number, CellTone> = {}) =>
    r.step(stepId, {
      vars: vars({
        values: [[...values], "int[]"],
        heap: [declared ? h.map((e) => e.v) : undefined, "list<int>"],
        x: [x, "int", { ended: xEnded }],
        i: [i, "int", { ended: bodyEnded }],
        parent: [parent, "int", { ended: parentEnded }],
      }),
      ops: o,
      focus,
      viz: {
        structures: declared ? heapStructures(h, { tones, ...(i !== undefined && !bodyEnded ? { i } : {}), ...(parent !== undefined && !parentEnded ? { extra: [{ name: "parent", index: parent }] } : {}) }) : [],
        badges: x !== undefined && !xEnded ? [{ label: "inserting", value: x, tone: "accent" }] : [],
        stats: [{ label: "Comparisons", value: comparisons }, { label: "Swaps", value: swaps }, { label: "Size", value: h.length }],
      },
    });
  r.call("buildHeap", { values: [...values] });
  snap("enter", [{ type: "call", fn: "buildHeap" }], []);
  declared = true;
  snap("init", assign("heap"), []);
  for (;;) {
    xIdx++;
    const has = xIdx < values.length;
    if (i !== undefined) bodyEnded = true;
    if (parent !== undefined) parentEnded = true;
    if (has) {
      x = values[xIdx] as number;
      xEnded = false;
    } else xEnded = x !== undefined;
    snap("loop", [checkOp("more values", has)], []);
    if (!has) break;
    h.push({ id: `e${xIdx}`, v: x as number });
    snap("push", assign("heap"), [`node:e${xIdx}`], { [h.length - 1]: "new" });
    i = h.length - 1;
    bodyEnded = false;
    snap("init-i", assign("i"), ["pointer:i"], { [i]: "new" });
    for (;;) {
      const up = i > 0;
      if (parent !== undefined) parentEnded = true;
      snap("up-loop", [checkOp(`${i} > 0`, up)], ["pointer:i"], { [i]: "new" });
      if (!up) break;
      parent = Math.floor((i - 1) / 2);
      parentEnded = false;
      snap("parent", assign("parent"), ["pointer:parent"], { [i]: "new", [parent]: "compare" });
      comparisons++;
      const ok = (h[parent] as HeapEl).v <= (h[i] as HeapEl).v;
      snap("check-order", [cmpOp((h[parent] as HeapEl).v, "<=", (h[i] as HeapEl).v, ok, "heap[parent]", "heap[i]")], [`heap[${parent}]`, `heap[${i}]`], { [i]: "compare", [parent]: "compare" });
      if (ok) {
        snap("stop", [], ["pointer:i"], { [i]: "found" });
        break;
      }
      [h[parent], h[i]] = [h[i] as HeapEl, h[parent] as HeapEl];
      swaps++;
      snap("swap", [{ type: "swap", i: parent, j: i }], [`heap[${parent}]`, `heap[${i}]`], { [parent]: "swap", [i]: "swap" });
      i = parent;
      snap("move-up", assign("i"), ["pointer:i"], { [i]: "new" });
    }
  }
  snap("return", [ret(h.map((e) => e.v))], []);
  r.ret();
  return r.finish(h.map((e) => e.v));
}
