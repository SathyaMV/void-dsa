import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { arrayStruct, assign, checkOp, cmpOp, loopVar, ret, vars } from "../kit";
import type { SortInput } from "../problems/sorting";

/**
 * Scope model: `swapped` and `j` live in the outer loop's body. In JS/Java they
 * disappear at the next outer check (blockEnded); Python keeps them.
 */
export function traceBubbleSort(input: SortInput): Trace {
  const r = new Recorder();
  const a = [...input.arr];
  const ids = a.map((_, k) => k);
  const n = a.length;
  let nDecl = false;
  let i: number | undefined, pyI: number | undefined;
  let iState: "none" | "loop" | "check-fail" | "ended" = "none";
  let j: number | undefined, pyJ: number | undefined;
  let jState: "none" | "loop" | "check-fail" | "ended" = "none";
  let swapped: boolean | undefined;
  let swappedEnded = false;
  let comparisons = 0, swaps = 0, sortedFrom = n;

  const snap = (stepId: string, ops: Op[], focus: string[], hl: { compare?: [number, number]; swap?: [number, number] } = {}) => {
    const tones: Record<number, CellTone> = {};
    for (let k = sortedFrom; k < n; k++) tones[k] = "sorted";
    if (hl.compare) for (const k of hl.compare) tones[k] = "compare";
    if (hl.swap) for (const k of hl.swap) tones[k] = "swap";
    const pointers = jState === "loop" && j !== undefined ? [{ name: "j", index: j }, { name: "j+1", index: j + 1 }] : [];
    r.step(stepId, {
      vars: vars({
        arr: [[...a], "int[]"],
        n: [nDecl ? n : undefined, "int"],
        i: loopVar(i, { pyLast: pyI, inLoop: iState === "loop", ended: iState === "ended" }),
        swapped: [swapped, "bool", { ended: swappedEnded }],
        j: loopVar(j, { pyLast: pyJ, inLoop: jState === "loop", ended: jState === "ended" }),
      }),
      ops,
      focus,
      viz: {
        structures: [arrayStruct({ id: "arr", label: "arr", values: [...a], ids: [...ids], display: "bars", tones, pointers })],
        badges: [],
        stats: [
          { label: "Comparisons", value: comparisons },
          { label: "Swaps", value: swaps },
          { label: "Pass", value: i === undefined ? 0 : Math.min(i + 1, n - 1) },
        ],
      },
    });
  };

  r.call("bubbleSort", { arr: [...a] });
  snap("enter", [{ type: "call", fn: "bubbleSort" }], ["array:arr"]);
  nDecl = true;
  snap("init-n", assign("n"), ["array:arr"]);
  for (i = 0; ; i++) {
    const holdsI = i < n - 1;
    iState = holdsI ? "loop" : "check-fail";
    if (holdsI) pyI = i;
    if (j !== undefined) jState = "ended";
    if (swapped !== undefined) swappedEnded = true;
    snap("outer", [checkOp(`${i} < ${n - 1}`, holdsI)], ["array:arr"]);
    if (!holdsI) break;
    swapped = false;
    swappedEnded = false;
    snap("reset-swapped", assign("swapped"), ["array:arr"]);
    for (j = 0; ; j++) {
      const holdsJ = j < n - 1 - i;
      jState = holdsJ ? "loop" : "check-fail";
      if (holdsJ) pyJ = j;
      snap("inner", [checkOp(`${j} < ${n - 1 - i}`, holdsJ)], holdsJ ? ["pointer:j"] : ["array:arr"]);
      if (!holdsJ) break;
      comparisons++;
      const bigger = (a[j] as number) > (a[j + 1] as number);
      snap("compare", [cmpOp(a[j] as number, ">", a[j + 1] as number, bigger, `arr[${j}]`, `arr[${j + 1}]`)], [`arr[${j}]`, `arr[${j + 1}]`], { compare: [j, j + 1] });
      if (bigger) {
        [a[j], a[j + 1]] = [a[j + 1] as number, a[j] as number];
        [ids[j], ids[j + 1]] = [ids[j + 1] as number, ids[j] as number];
        swaps++;
        snap("swap", [{ type: "swap", i: j, j: j + 1 }], [`arr[${j}]`, `arr[${j + 1}]`], { swap: [j, j + 1] });
        swapped = true;
        snap("mark-swapped", assign("swapped"), ["array:arr"]);
      }
    }
    // The largest unsorted value has bubbled into its final place.
    sortedFrom = n - 1 - i;
    jState = "ended";
    snap("check-swapped", [checkOp("!swapped", !swapped)], ["array:arr"]);
    if (!swapped) {
      sortedFrom = 0;
      snap("early-exit", [], ["array:arr"]);
      break;
    }
  }
  sortedFrom = 0;
  iState = "ended";
  if (swapped !== undefined) swappedEnded = true;
  snap("return", [ret([...a])], ["array:arr"]);
  r.ret();
  return r.finish([...a]);
}
