import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Pointer, Structure, Trace, VarEntry } from "../../engine/types";
import { arrayStruct, assign, checkOp, cmpOp, ret, vars } from "../kit";
import type { SortInput } from "../problems/sorting";

interface View {
  locals: Record<string, VarEntry>;
  range?: [number, number];
  merged?: [number, number];
  k?: number;
  left?: number[];
  right?: number[];
  i?: number;
  j?: number;
  hl?: Record<number, CellTone>;
}

export function traceMergeSort(input: SortInput): Trace {
  const r = new Recorder();
  const a = [...input.arr];
  const n = a.length;
  let comparisons = 0, writes = 0, depth = 0, maxDepth = 0;

  const snap = (stepId: string, view: View, ops: Op[], focus: string[]) => {
    const tones: Record<number, CellTone> = {};
    if (view.range) for (let x = 0; x < n; x++) if (x < view.range[0] || x > view.range[1]) tones[x] = "muted";
    if (view.merged) for (let x = view.merged[0]; x <= view.merged[1]; x++) tones[x] = "sorted";
    Object.assign(tones, view.hl ?? {});
    const pointers: Pointer[] = view.k !== undefined && view.range && view.k <= view.range[1] ? [{ name: "k", index: view.k }] : [];
    const structures: Structure[] = [
      arrayStruct({ id: "arr", label: "arr", values: [...a], display: "bars", tones, pointers, ...(view.range ? { range: view.range, rangeLabel: `arr[${view.range[0]}..${view.range[1]}]` } : {}) }),
    ];
    if (view.left) structures.push(arrayStruct({ id: "left", label: "left", values: [...view.left], pointers: view.i !== undefined && view.i < view.left.length ? [{ name: "i", index: view.i }] : [], tones: Object.fromEntries(view.left.map((_, x) => [x, x < (view.i ?? 0) ? "eliminated" : "default"])) }));
    if (view.right) structures.push(arrayStruct({ id: "right", label: "right", values: [...view.right], pointers: view.j !== undefined && view.j < view.right.length ? [{ name: "j", index: view.j }] : [], tones: Object.fromEntries(view.right.map((_, x) => [x, x < (view.j ?? 0) ? "eliminated" : "default"])) }));
    r.step(stepId, {
      vars: { arr: { value: [...a], kind: "int[]" }, ...view.locals },
      ops,
      focus,
      viz: {
        structures,
        badges: [],
        stats: [
          { label: "Comparisons", value: comparisons },
          { label: "Writes", value: writes },
          { label: "Depth", value: depth },
        ],
      },
    });
  };

  const sort = (lo: number, hi: number) => {
    r.call("sort", { lo, hi });
    depth++;
    maxDepth = Math.max(maxDepth, depth);
    const L = () => vars({ lo: [lo, "int"], hi: [hi, "int"] });
    snap("sort-enter", { locals: L(), range: [lo, hi] }, [{ type: "call", fn: "sort" }], [`range:arr`]);
    const base = lo >= hi;
    snap("base", { locals: L(), range: [lo, hi] }, [checkOp(`${lo} >= ${hi}`, base)], ["range:arr"]);
    if (base) {
      snap("base-return", { locals: L(), range: [lo, hi], merged: [lo, hi] }, [ret(null)], ["range:arr"]);
      depth--;
      r.ret();
      return;
    }
    const mid = Math.floor((lo + hi) / 2);
    const M = () => vars({ lo: [lo, "int"], hi: [hi, "int"], mid: [mid, "int"] });
    snap("mid", { locals: M(), range: [lo, hi], hl: { [mid]: "pivot" } }, assign("mid"), [`arr[${mid}]`]);
    snap("sort-left", { locals: M(), range: [lo, mid] }, [{ type: "call", fn: "sort" }], ["range:arr"]);
    sort(lo, mid);
    snap("sort-right", { locals: M(), range: [mid + 1, hi] }, [{ type: "call", fn: "sort" }], ["range:arr"]);
    sort(mid + 1, hi);
    snap("merge-call", { locals: M(), range: [lo, hi] }, [{ type: "call", fn: "merge" }], ["range:arr"]);
    merge(lo, mid, hi);
    depth--;
    r.ret();
  };

  const merge = (lo: number, mid: number, hi: number) => {
    r.call("merge", { lo, mid, hi });
    depth++;
    let left: number[] | undefined, right: number[] | undefined;
    let i: number | undefined, j: number | undefined, k: number | undefined;
    const L = () =>
      vars({ lo: [lo, "int"], mid: [mid, "int"], hi: [hi, "int"], left: [left ? [...left] : undefined, "int[]"], right: [right ? [...right] : undefined, "int[]"], i: [i, "int"], j: [j, "int"], k: [k, "int"] });
    const V = (extra: Partial<View> = {}): View => ({
      locals: L(),
      range: [lo, hi],
      ...(k !== undefined && k > lo ? { merged: [lo, k - 1] as [number, number] } : {}),
      ...(k !== undefined ? { k } : {}),
      ...(left ? { left } : {}),
      ...(right ? { right } : {}),
      ...(i !== undefined ? { i } : {}),
      ...(j !== undefined ? { j } : {}),
      ...extra,
    });
    snap("merge-enter", V(), [{ type: "call", fn: "merge" }], ["range:arr"]);
    left = a.slice(lo, mid + 1);
    snap("copy-left", V(), assign("left"), ["array:left"]);
    right = a.slice(mid + 1, hi + 1);
    snap("copy-right", V(), assign("right"), ["array:right"]);
    i = 0; j = 0; k = lo;
    snap("init-ptrs", V(), assign("i", "j", "k"), ["pointer:i", "pointer:j", "pointer:k"]);
    for (;;) {
      const holds = i < left.length && j < right.length;
      snap("merge-loop", V(), [checkOp(`${i} < ${left.length} && ${j} < ${right.length}`, holds)], ["pointer:i", "pointer:j"]);
      if (!holds) break;
      comparisons++;
      const takeLeft = (left[i] as number) <= (right[j] as number);
      snap("merge-compare", V(), [cmpOp(left[i] as number, "<=", right[j] as number, takeLeft, `left[${i}]`, `right[${j}]`)], [`left[${i}]`, `right[${j}]`]);
      if (takeLeft) {
        a[k] = left[i] as number;
        writes++;
        i++;
        snap("take-left", V({ hl: { [k]: "new" } }), assign("arr", "i"), [`arr[${k}]`]);
      } else {
        a[k] = right[j] as number;
        writes++;
        j++;
        snap("take-right", V({ hl: { [k]: "new" } }), assign("arr", "j"), [`arr[${k}]`]);
      }
      k++;
      snap("inc-k", V(), assign("k"), ["pointer:k"]);
    }
    for (;;) {
      const holds = i < left.length;
      snap("rest-left", V(), [checkOp(`${i} < ${left.length}`, holds)], ["array:left"]);
      if (!holds) break;
      a[k] = left[i] as number;
      writes++;
      i++;
      k++;
      snap("copy-rest-left", V({ hl: { [k - 1]: "new" } }), assign("arr", "i", "k"), [`arr[${k - 1}]`]);
    }
    for (;;) {
      const holds = j < right.length;
      snap("rest-right", V(), [checkOp(`${j} < ${right.length}`, holds)], ["array:right"]);
      if (!holds) break;
      a[k] = right[j] as number;
      writes++;
      j++;
      k++;
      snap("copy-rest-right", V({ hl: { [k - 1]: "new" } }), assign("arr", "j", "k"), [`arr[${k - 1}]`]);
    }
    depth--;
    r.ret();
  };

  r.call("mergeSort", { arr: [...a] });
  snap("enter", { locals: {} }, [{ type: "call", fn: "mergeSort" }], ["array:arr"]);
  snap("start", { locals: {} }, [{ type: "call", fn: "sort" }], ["array:arr"]);
  sort(0, n - 1);
  snap("return", { locals: {}, merged: [0, n - 1] }, [ret([...a])], ["array:arr"]);
  r.ret();
  return r.finish([...a]);
}
