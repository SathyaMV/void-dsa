import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Pointer, Trace, VarEntry } from "../../engine/types";
import { arrayStruct, assign, checkOp, cmpOp, loopVar, ret, vars } from "../kit";
import type { SortInput } from "../problems/sorting";

export function traceQuickSort(input: SortInput): Trace {
  const r = new Recorder();
  const a = [...input.arr];
  const ids = a.map((_, k) => k);
  const n = a.length;
  const done = new Set<number>();
  let comparisons = 0, swaps = 0, depth = 0;

  const snap = (stepId: string, locals: Record<string, VarEntry>, view: { range?: [number, number]; pointers?: Pointer[]; hl?: Record<number, CellTone>; pivotAt?: number }, ops: Op[], focus: string[]) => {
    const tones: Record<number, CellTone> = {};
    if (view.range) for (let x = 0; x < n; x++) if (x < view.range[0] || x > view.range[1]) tones[x] = "muted";
    for (const x of done) tones[x] = "sorted";
    if (view.pivotAt !== undefined) tones[view.pivotAt] = "pivot";
    Object.assign(tones, view.hl ?? {});
    r.step(stepId, {
      vars: { arr: { value: [...a], kind: "int[]" }, ...locals },
      ops,
      focus,
      viz: {
        structures: [arrayStruct({ id: "arr", label: "arr", values: [...a], ids: [...ids], display: "bars", tones, pointers: view.pointers ?? [], ...(view.range ? { range: view.range, rangeLabel: `arr[${view.range[0]}..${view.range[1]}]` } : {}) })],
        badges: [],
        stats: [
          { label: "Comparisons", value: comparisons },
          { label: "Swaps", value: swaps },
          { label: "Depth", value: depth },
        ],
      },
    });
  };
  const swap = (x: number, y: number) => {
    [a[x], a[y]] = [a[y] as number, a[x] as number];
    [ids[x], ids[y]] = [ids[y] as number, ids[x] as number];
    swaps++;
  };

  const sort = (lo: number, hi: number) => {
    r.call("sort", { lo, hi });
    depth++;
    let p: number | undefined;
    const L = () => vars({ lo: [lo, "int"], hi: [hi, "int"], p: [p, "int"] });
    snap("sort-enter", L(), { range: [lo, hi] }, [{ type: "call", fn: "sort" }], ["range:arr"]);
    const base = lo >= hi;
    snap("base", L(), { range: [lo, hi] }, [checkOp(`${lo} >= ${hi}`, base)], ["range:arr"]);
    if (base) {
      if (lo === hi) done.add(lo);
      snap("base-return", L(), { range: [lo, hi] }, [ret(null)], ["range:arr"]);
      depth--;
      r.ret();
      return;
    }
    snap("partition-call", L(), { range: [lo, hi] }, [{ type: "call", fn: "partition" }], ["range:arr"]);
    p = partition(lo, hi);
    snap("sort-left", L(), { range: [lo, p - 1], pointers: [{ name: "p", index: p }] }, [{ type: "call", fn: "sort" }], ["pointer:p"]);
    sort(lo, p - 1);
    snap("sort-right", L(), { range: [p + 1, hi], pointers: [{ name: "p", index: p }] }, [{ type: "call", fn: "sort" }], ["pointer:p"]);
    sort(p + 1, hi);
    depth--;
    r.ret();
  };

  const partition = (lo: number, hi: number): number => {
    r.call("partition", { lo, hi });
    depth++;
    let pivot: number | undefined, i: number | undefined, j: number | undefined, pyJ: number | undefined;
    let jState: "none" | "loop" | "fail" | "ended" = "none";
    const L = () =>
      vars({ lo: [lo, "int"], hi: [hi, "int"], pivot: [pivot, "int"], i: [i, "int"], j: loopVar(j, { pyLast: pyJ, inLoop: jState === "loop", ended: jState === "ended" }) });
    const P = (): Pointer[] => {
      const out: Pointer[] = [];
      if (i !== undefined) out.push({ name: "i", index: i });
      if (j !== undefined && jState === "loop") out.push({ name: "j", index: j });
      return out;
    };
    snap("part-enter", L(), { range: [lo, hi] }, [{ type: "call", fn: "partition" }], ["range:arr"]);
    pivot = a[hi] as number;
    snap("pick-pivot", L(), { range: [lo, hi], pivotAt: hi }, assign("pivot"), [`arr[${hi}]`]);
    i = lo;
    snap("init-i", L(), { range: [lo, hi], pivotAt: hi, pointers: P() }, assign("i"), ["pointer:i"]);
    for (j = lo; ; j++) {
      const holds = j < hi;
      jState = holds ? "loop" : "fail";
      if (holds) pyJ = j;
      snap("loop", L(), { range: [lo, hi], pivotAt: hi, pointers: P() }, [checkOp(`${j} < ${hi}`, holds)], holds ? ["pointer:j"] : ["range:arr"]);
      if (!holds) break;
      comparisons++;
      const less = (a[j] as number) < pivot;
      snap("compare", L(), { range: [lo, hi], pivotAt: hi, pointers: P(), hl: { [j]: "compare" } }, [cmpOp(a[j] as number, "<", pivot, less, `arr[${j}]`, "pivot")], [`arr[${j}]`]);
      if (less) {
        swap(i, j);
        snap("swap", L(), { range: [lo, hi], pivotAt: hi, pointers: P(), hl: { [i]: "swap", [j]: "swap" } }, [{ type: "swap", i, j }], [`arr[${i}]`, `arr[${j}]`]);
        i++;
        snap("inc-i", L(), { range: [lo, hi], pivotAt: hi, pointers: P() }, assign("i"), ["pointer:i"]);
      }
    }
    jState = "ended";
    swap(i, hi);
    done.add(i);
    snap("place-pivot", L(), { range: [lo, hi], pointers: P(), hl: { [i]: "found" } }, [{ type: "swap", i, j: hi }], [`arr[${i}]`]);
    snap("part-return", L(), { range: [lo, hi], pointers: P(), hl: { [i]: "found" } }, [ret(i)], [`arr[${i}]`]);
    depth--;
    r.ret();
    return i;
  };

  r.call("quickSort", { arr: [...a] });
  snap("enter", {}, {}, [{ type: "call", fn: "quickSort" }], ["array:arr"]);
  snap("start", {}, {}, [{ type: "call", fn: "sort" }], ["array:arr"]);
  sort(0, n - 1);
  for (let x = 0; x < n; x++) done.add(x);
  snap("return", {}, {}, [ret([...a])], ["array:arr"]);
  r.ret();
  return r.finish([...a]);
}
