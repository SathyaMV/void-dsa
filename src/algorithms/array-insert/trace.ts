import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { arrayStruct, assign, checkOp, type LoopState, loopVarS, ret, vars } from "../kit";
import type { ArrayOpInput } from "../problems/arrays";

export function traceArrayInsert({ arr: input, index, value }: ArrayOpInput): Trace {
  const r = new Recorder();
  const a = [...input];
  let i: number | undefined, pyI: number | undefined, iS: LoopState = "none";
  let moves = 0;
  const snap = (stepId: string, ops: Op[], focus: string[], hl: Record<number, CellTone> = {}) =>
    r.step(stepId, {
      vars: vars({ arr: [[...a], "list<int>"], index: [index, "int"], value: [value, "int"], i: loopVarS(i, pyI, iS) }),
      ops,
      focus,
      viz: {
        structures: [arrayStruct({ id: "arr", label: "arr", values: [...a], tones: hl, pointers: [{ name: "index", index }, ...(iS === "loop" && i !== undefined ? [{ name: "i", index: i }] : [])] })],
        badges: [{ label: "value", value, tone: "accent" }],
        stats: [{ label: "Elements moved", value: moves }, { label: "Length", value: a.length }],
      },
    });
  r.call("insertAt", { arr: [...a], index, value });
  snap("enter", [{ type: "call", fn: "insertAt" }], ["array:arr", "pointer:index"]);
  a.push(0);
  snap("grow", assign("arr"), [`arr[${a.length - 1}]`], { [a.length - 1]: "new" });
  for (i = a.length - 1; ; i--) {
    const h = i > index;
    iS = h ? "loop" : "check-fail";
    if (h) pyI = i;
    snap("loop", [checkOp(`${i} > ${index}`, h)], h ? ["pointer:i"] : ["pointer:index"]);
    if (!h) break;
    a[i] = a[i - 1] as number;
    moves++;
    snap("shift", assign("arr"), [`arr[${i}]`, `arr[${i - 1}]`], { [i]: "swap", [i - 1]: "compare" });
  }
  iS = "ended";
  a[index] = value;
  snap("place", assign("arr"), [`arr[${index}]`, "badge:value"], { [index]: "found" });
  snap("return", [ret([...a])], ["array:arr"]);
  r.ret();
  return r.finish([...a]);
}
