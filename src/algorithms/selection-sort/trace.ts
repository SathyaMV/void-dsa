import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Pointer, Trace } from "../../engine/types";
import { arrayStruct, assign, checkOp, cmpOp, type LoopState, loopVarS, ret, vars } from "../kit";
import type { SortInput } from "../problems/sorting";

export function traceSelectionSort(input: SortInput): Trace {
  const r = new Recorder();
  const a = [...input.arr];
  const ids = a.map((_, k) => k);
  const n = a.length;
  let nDecl = false;
  let i: number | undefined, pyI: number | undefined, iS: LoopState = "none";
  let j: number | undefined, pyJ: number | undefined, jS: LoopState = "none";
  let smallest: number | undefined, smallestEnded = false;
  let comparisons = 0, swaps = 0, sortedTo = 0;

  const snap = (stepId: string, ops: Op[], focus: string[], hl: { compare?: number[]; swap?: number[] } = {}) => {
    const tones: Record<number, CellTone> = {};
    for (let k = 0; k < sortedTo; k++) tones[k] = "sorted";
    if (smallest !== undefined && !smallestEnded) tones[smallest] = "pivot";
    if (hl.compare) for (const k of hl.compare) tones[k] = "compare";
    if (hl.swap) for (const k of hl.swap) tones[k] = "swap";
    const pointers: Pointer[] = [];
    if (iS === "loop" && i !== undefined) pointers.push({ name: "i", index: i });
    if (smallest !== undefined && !smallestEnded) pointers.push({ name: "smallest", index: smallest });
    if (jS === "loop" && j !== undefined) pointers.push({ name: "j", index: j });
    r.step(stepId, {
      vars: vars({
        arr: [[...a], "int[]"],
        n: [nDecl ? n : undefined, "int"],
        i: loopVarS(i, pyI, iS),
        smallest: [smallest, "int", { ended: smallestEnded }],
        j: loopVarS(j, pyJ, jS),
      }),
      ops,
      focus,
      viz: {
        structures: [arrayStruct({ id: "arr", label: "arr", values: [...a], ids: [...ids], display: "bars", tones, pointers })],
        badges: smallest !== undefined && !smallestEnded ? [{ label: "smallest so far", value: a[smallest] as number, tone: "accent" }] : [],
        stats: [
          { label: "Comparisons", value: comparisons },
          { label: "Swaps", value: swaps },
          { label: "Sorted", value: sortedTo },
        ],
      },
    });
  };

  r.call("selectionSort", { arr: [...a] });
  snap("enter", [{ type: "call", fn: "selectionSort" }], ["array:arr"]);
  nDecl = true;
  snap("init-n", assign("n"), ["array:arr"]);
  for (i = 0; ; i++) {
    const holdsI = i < n - 1;
    iS = holdsI ? "loop" : "check-fail";
    if (holdsI) pyI = i;
    if (j !== undefined) jS = "ended";
    if (smallest !== undefined) smallestEnded = true;
    snap("outer", [checkOp(`${i} < ${n - 1}`, holdsI)], holdsI ? ["pointer:i"] : ["array:arr"]);
    if (!holdsI) break;
    smallest = i;
    smallestEnded = false;
    snap("init-smallest", assign("smallest"), ["pointer:smallest"]);
    for (j = i + 1; ; j++) {
      const holdsJ = j < n;
      jS = holdsJ ? "loop" : "check-fail";
      if (holdsJ) pyJ = j;
      snap("inner", [checkOp(`${j} < ${n}`, holdsJ)], holdsJ ? ["pointer:j"] : ["array:arr"]);
      if (!holdsJ) break;
      comparisons++;
      const less = (a[j] as number) < (a[smallest] as number);
      snap("compare", [cmpOp(a[j] as number, "<", a[smallest] as number, less, `arr[${j}]`, `arr[${smallest}]`)], [`arr[${j}]`, `arr[${smallest}]`], { compare: [j] });
      if (less) {
        smallest = j;
        snap("new-smallest", assign("smallest"), ["pointer:smallest"]);
      }
    }
    jS = "ended";
    const needSwap = smallest !== i;
    snap("check-swap", [cmpOp(smallest, "!=", i, needSwap, "smallest", "i")], ["pointer:smallest", "pointer:i"]);
    if (needSwap) {
      [a[i], a[smallest]] = [a[smallest] as number, a[i] as number];
      [ids[i], ids[smallest]] = [ids[smallest] as number, ids[i] as number];
      swaps++;
      sortedTo = i + 1;
      snap("swap", [{ type: "swap", i, j: smallest }], [`arr[${i}]`, `arr[${smallest}]`], { swap: [i, smallest] });
    } else sortedTo = i + 1;
  }
  sortedTo = n;
  iS = "ended";
  if (smallest !== undefined) smallestEnded = true;
  snap("return", [ret([...a])], ["array:arr"]);
  r.ret();
  return r.finish([...a]);
}
