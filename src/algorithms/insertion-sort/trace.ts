import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Pointer, Trace } from "../../engine/types";
import { arrayStruct, assign, checkOp, type LoopState, loopVarS, ret, vars } from "../kit";
import type { SortInput } from "../problems/sorting";

export function traceInsertionSort(input: SortInput): Trace {
  const r = new Recorder();
  const a = [...input.arr];
  const n = a.length;
  let i: number | undefined, pyI: number | undefined, iS: LoopState = "none";
  let key: number | undefined, j: number | undefined, bodyEnded = false;
  let comparisons = 0, shifts = 0, sortedTo = 1;

  const snap = (stepId: string, ops: Op[], focus: string[], hl: { compare?: number; shift?: number; placed?: number } = {}) => {
    const tones: Record<number, CellTone> = {};
    for (let k = 0; k < Math.min(sortedTo, n); k++) tones[k] = "sorted";
    if (hl.compare !== undefined) tones[hl.compare] = "compare";
    if (hl.shift !== undefined) tones[hl.shift] = "swap";
    if (hl.placed !== undefined) tones[hl.placed] = "found";
    const pointers: Pointer[] = [];
    if (iS === "loop" && i !== undefined) pointers.push({ name: "i", index: i });
    if (j !== undefined && !bodyEnded) pointers.push({ name: "j", index: j });
    r.step(stepId, {
      vars: vars({
        arr: [[...a], "int[]"],
        i: loopVarS(i, pyI, iS),
        key: [key, "int", { ended: bodyEnded }],
        j: [j, "int", { ended: bodyEnded }],
      }),
      ops,
      focus,
      viz: {
        structures: [arrayStruct({ id: "arr", label: "arr", values: [...a], display: "bars", tones, pointers })],
        badges: key !== undefined && !bodyEnded ? [{ label: "key", value: key, tone: "accent" }] : [],
        stats: [
          { label: "Comparisons", value: comparisons },
          { label: "Shifts", value: shifts },
          { label: "Sorted", value: Math.min(sortedTo, n) },
        ],
      },
    });
  };

  r.call("insertionSort", { arr: [...a] });
  snap("enter", [{ type: "call", fn: "insertionSort" }], ["array:arr"]);
  for (i = 1; ; i++) {
    const holds = i < n;
    iS = holds ? "loop" : "check-fail";
    if (holds) pyI = i;
    if (key !== undefined) bodyEnded = true;
    snap("outer", [checkOp(`${i} < ${n}`, holds)], holds ? ["pointer:i"] : ["array:arr"]);
    if (!holds) break;
    key = a[i] as number;
    bodyEnded = false;
    j = undefined;
    snap("take-key", assign("key"), [`arr[${i}]`, "badge:key"]);
    j = i - 1;
    snap("init-j", assign("j"), ["pointer:j"]);
    for (;;) {
      const inRange = j >= 0;
      if (inRange) comparisons++;
      const bigger = inRange && (a[j] as number) > key;
      snap("check", [checkOp(inRange ? `${j} >= 0 && ${a[j]} > ${key}` : `${j} >= 0`, bigger)], inRange ? [`arr[${j}]`, "badge:key"] : ["pointer:j"], inRange ? { compare: j } : {});
      if (!bigger) break;
      a[j + 1] = a[j] as number;
      shifts++;
      snap("shift", assign("arr"), [`arr[${j + 1}]`], { shift: j + 1 });
      j--;
      snap("dec-j", assign("j"), ["pointer:j"]);
    }
    a[j + 1] = key;
    sortedTo = i + 1;
    snap("insert", assign("arr"), [`arr[${j + 1}]`, "badge:key"], { placed: j + 1 });
  }
  iS = "ended";
  bodyEnded = true;
  sortedTo = n;
  snap("return", [ret([...a])], ["array:arr"]);
  r.ret();
  return r.finish([...a]);
}
