import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { arrayStruct, assign, checkOp, type LoopState, loopVarS, ret, vars } from "../kit";
import type { WindowInput } from "../problems/arrays";

/** Both loops use `i`. In JS/Java they are two different block-scoped variables; in Python it's one variable. */
export function traceSlidingWindow({ arr, k }: WindowInput): Trace {
  const r = new Recorder();
  const n = arr.length;
  let windowSum: number | undefined, best: number | undefined;
  let i: number | undefined, pyI: number | undefined, iS: LoopState = "none";
  let lo = 0, hi = -1;
  let ops = 0;
  const snap = (stepId: string, o: Op[], focus: string[], hl: Record<number, CellTone> = {}) => {
    r.step(stepId, {
      vars: vars({ arr: [[...arr], "int[]"], k: [k, "int"], window: [windowSum, "int"], best: [best, "int"], i: loopVarS(i, pyI, iS) }),
      ops: o,
      focus,
      viz: {
        structures: [arrayStruct({ id: "arr", label: "arr", values: [...arr], tones: hl, pointers: iS === "loop" && i !== undefined ? [{ name: "i", index: i }] : [], ...(hi >= lo ? { range: [lo, hi] as const, rangeLabel: `window ${lo}..${hi}` } : {}) })],
        badges: [...(windowSum !== undefined ? [{ label: "window", value: windowSum, tone: "muted" as const }] : []), ...(best !== undefined ? [{ label: "best", value: best, tone: "success" as const }] : [])],
        stats: [{ label: "Additions", value: ops }, { label: "Window size", value: k }],
      },
    });
  };
  r.call("maxWindowSum", { arr: [...arr], k });
  snap("enter", [{ type: "call", fn: "maxWindowSum" }], ["array:arr"]);
  windowSum = 0;
  snap("init-window", assign("window"), ["badge:window"]);
  for (i = 0; ; i++) {
    const h = i < k;
    iS = h ? "loop" : "check-fail";
    if (h) pyI = i;
    snap("first-loop", [checkOp(`${i} < ${k}`, h)], h ? ["pointer:i"] : ["range:arr"]);
    if (!h) break;
    windowSum += arr[i] as number;
    ops++;
    hi = i;
    snap("first-add", assign("window"), [`arr[${i}]`, "badge:window"], { [i]: "new" });
  }
  iS = "ended";
  best = windowSum;
  snap("init-best", assign("best"), ["badge:best"]);
  // Second loop: a fresh `i` in JS/Java. Python reuses the same variable.
  i = undefined;
  for (let j = k; ; j++) {
    const h = j < n;
    i = j;
    iS = h ? "loop" : "check-fail";
    if (h) pyI = j;
    snap("slide", [checkOp(`${j} < ${n}`, h)], h ? ["pointer:i"] : ["range:arr"]);
    if (!h) break;
    windowSum += (arr[j] as number) - (arr[j - k] as number);
    ops += 2;
    lo = j - k + 1;
    hi = j;
    snap("move", assign("window"), [`arr[${j}]`, `arr[${j - k}]`, "range:arr", "badge:window"], { [j]: "new", [j - k]: "removed" });
    best = Math.max(best, windowSum);
    snap("update-best", assign("best"), ["badge:best"]);
  }
  iS = "ended";
  snap("return", [ret(best)], ["badge:best"]);
  r.ret();
  return r.finish(best);
}
