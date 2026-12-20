import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { arrayStruct, assign, checkOp, type LoopState, loopVarS, ret, vars } from "../kit";
import type { ArrayOpInput } from "../problems/arrays";

export function traceArrayDelete({ arr: input, index }: ArrayOpInput): Trace {
  const r = new Recorder();
  const a = [...input];
  let i: number | undefined, pyI: number | undefined, iS: LoopState = "none";
  let moves = 0;
  const snap = (stepId: string, ops: Op[], focus: string[], hl: Record<number, CellTone> = {}) =>
    r.step(stepId, {
      vars: vars({ arr: [[...a], "list<int>"], index: [index, "int"], i: loopVarS(i, pyI, iS) }),
      ops,
      focus,
      viz: {
        structures: [arrayStruct({ id: "arr", label: "arr", values: [...a], tones: hl, pointers: [{ name: "index", index }, ...(iS === "loop" && i !== undefined ? [{ name: "i", index: i }] : [])] })],
        badges: [],
        stats: [{ label: "Elements moved", value: moves }, { label: "Length", value: a.length }],
      },
    });
  r.call("deleteAt", { arr: [...a], index });
  snap("enter", [{ type: "call", fn: "deleteAt" }], ["array:arr", "pointer:index"], { [index]: "removed" });
  for (i = index; ; i++) {
    const h = i < a.length - 1;
    iS = h ? "loop" : "check-fail";
    if (h) pyI = i;
    snap("loop", [checkOp(`${i} < ${a.length - 1}`, h)], h ? ["pointer:i"] : ["array:arr"]);
    if (!h) break;
    a[i] = a[i + 1] as number;
    moves++;
    snap("shift", assign("arr"), [`arr[${i}]`, `arr[${i + 1}]`], { [i]: "swap", [i + 1]: "compare" });
  }
  iS = "ended";
  a.pop();
  snap("shrink", assign("arr"), ["array:arr"]);
  snap("return", [ret([...a])], ["array:arr"]);
  r.ret();
  return r.finish([...a]);
}
