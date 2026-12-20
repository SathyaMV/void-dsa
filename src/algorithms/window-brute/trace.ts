import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Pointer, Trace } from "../../engine/types";
import { arrayStruct, assign, checkOp, type LoopState, loopVarS, ret, vars } from "../kit";
import type { WindowInput } from "../problems/arrays";

export function traceWindowBrute({ arr, k }: WindowInput): Trace {
  const r = new Recorder();
  const n = arr.length;
  let best: number | undefined;
  let start: number | undefined, pyS: number | undefined, sS: LoopState = "none";
  let total: number | undefined, totalEnded = false;
  let i: number | undefined, pyI: number | undefined, iS: LoopState = "none";
  let adds = 0;
  const snap = (stepId: string, ops: Op[], focus: string[], hl: Record<number, CellTone> = {}) => {
    const pointers: Pointer[] = [];
    if (sS === "loop" && start !== undefined) pointers.push({ name: "start", index: start });
    if (iS === "loop" && i !== undefined) pointers.push({ name: "i", index: i });
    const inWindow = sS === "loop" && start !== undefined;
    r.step(stepId, {
      vars: vars({ arr: [[...arr], "int[]"], k: [k, "int"], best: [best, "int"], start: loopVarS(start, pyS, sS), total: [total, "int", { ended: totalEnded }], i: loopVarS(i, pyI, iS) }),
      ops,
      focus,
      viz: {
        structures: [arrayStruct({ id: "arr", label: "arr", values: [...arr], pointers, tones: hl, ...(inWindow ? { range: [start as number, (start as number) + k - 1] as const, rangeLabel: `window of ${k}` } : {}) })],
        badges: [...(best !== undefined ? [{ label: "best", value: best, tone: "success" as const }] : []), ...(total !== undefined && !totalEnded ? [{ label: "total", value: total, tone: "muted" as const }] : [])],
        stats: [{ label: "Additions", value: adds }, { label: "Windows", value: Math.max(0, n - k + 1) }],
      },
    });
  };
  r.call("maxWindowSum", { arr: [...arr], k });
  snap("enter", [{ type: "call", fn: "maxWindowSum" }], ["array:arr"]);
  best = 0;
  snap("init-best", assign("best"), ["badge:best"]);
  for (start = 0; ; start++) {
    const holds = start <= n - k;
    sS = holds ? "loop" : "check-fail";
    if (holds) pyS = start;
    if (i !== undefined) iS = "ended";
    if (total !== undefined) totalEnded = true;
    snap("outer", [checkOp(`${start} <= ${n - k}`, holds)], holds ? ["pointer:start", "range:arr"] : ["array:arr"]);
    if (!holds) break;
    total = 0;
    totalEnded = false;
    snap("init-total", assign("total"), ["badge:total"]);
    for (i = start; ; i++) {
      const hi = i < start + k;
      iS = hi ? "loop" : "check-fail";
      if (hi) pyI = i;
      snap("inner", [checkOp(`${i} < ${start + k}`, hi)], hi ? ["pointer:i"] : ["range:arr"]);
      if (!hi) break;
      total += arr[i] as number;
      adds++;
      snap("add", assign("total"), [`arr[${i}]`, "badge:total"], { [i]: "compare" });
    }
    iS = "ended";
    best = Math.max(best, total);
    snap("update-best", assign("best"), ["badge:best", "badge:total"]);
  }
  sS = "ended";
  if (total !== undefined) totalEnded = true;
  snap("return", [ret(best)], ["badge:best"]);
  r.ret();
  return r.finish(best);
}
