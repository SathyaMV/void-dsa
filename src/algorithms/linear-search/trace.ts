import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { arrayStruct, checkOp, cmpOp, loopVar, ret, vars } from "../kit";
import type { SearchInput } from "../problems/searching";

export function traceLinearSearch({ arr, target }: SearchInput): Trace {
  const r = new Recorder();
  const n = arr.length;
  let i: number | undefined;
  let pyLast: number | undefined;
  let inLoop = false;
  let ended = false;
  let comparisons = 0;

  const snap = (stepId: string, ops: Op[], focus: string[], extra: { compareAt?: number; foundAt?: number } = {}) => {
    const tones: Record<number, CellTone> = {};
    if (i !== undefined) for (let k = 0; k < Math.min(i, n); k++) tones[k] = "eliminated";
    if (extra.compareAt !== undefined) tones[extra.compareAt] = "compare";
    if (extra.foundAt !== undefined) tones[extra.foundAt] = "found";
    r.step(stepId, {
      vars: vars({
        arr: [[...arr], "int[]"],
        target: [target, "int"],
        i: loopVar(i, { pyLast, inLoop, ended }),
      }),
      ops,
      focus,
      viz: {
        structures: [arrayStruct({ id: "arr", label: "arr", values: [...arr], tones, pointers: inLoop && i !== undefined && i < n ? [{ name: "i", index: i }] : [] })],
        badges: [{ label: "target", value: target, tone: "accent" }],
        stats: [
          { label: "Comparisons", value: comparisons },
          { label: "Checked", value: Math.min(i ?? 0, n) },
          { label: "Array size", value: n },
        ],
      },
    });
  };

  r.call("linearSearch", { arr: [...arr], target });
  snap("enter", [{ type: "call", fn: "linearSearch" }], ["array:arr", "badge:target"]);
  for (i = 0; ; i++) {
    const holds = i < n;
    inLoop = holds;
    if (holds) pyLast = i;
    snap("loop", [checkOp(`i < ${n}`, holds)], holds ? ["pointer:i"] : ["array:arr"]);
    if (!holds) break;
    comparisons++;
    const found = arr[i] === target;
    snap("check", [cmpOp(arr[i] as number, "==", target, found, `arr[${i}]`, "target")], [`arr[${i}]`, "badge:target"], { compareAt: i });
    if (found) {
      snap("return-found", [ret(i)], [`arr[${i}]`], { foundAt: i });
      r.ret();
      return r.finish(i);
    }
  }
  inLoop = false;
  ended = true;
  snap("return-not-found", [ret(-1)], ["array:arr", "badge:target"]);
  r.ret();
  return r.finish(-1);
}
