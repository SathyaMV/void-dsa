import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { arrayStruct, assign, cmpOp, ret, vars } from "../kit";
import type { ArrayOpInput } from "../problems/arrays";

export function traceArrayReverse({ arr: input }: ArrayOpInput): Trace {
  const r = new Recorder();
  const a = [...input];
  const ids = a.map((_, k) => k);
  const n = a.length;
  let left: number | undefined, right: number | undefined, swaps = 0;
  const snap = (stepId: string, ops: Op[], focus: string[], hl: Record<number, CellTone> = {}) => {
    const tones: Record<number, CellTone> = {};
    if (left !== undefined && right !== undefined) for (let k = 0; k < n; k++) if (k < left || k > right) tones[k] = "sorted";
    r.step(stepId, {
      vars: vars({ arr: [[...a], "int[]"], left: [left, "int"], right: [right, "int"] }),
      ops,
      focus,
      viz: {
        structures: [arrayStruct({ id: "arr", label: "arr", values: [...a], ids: [...ids], tones: { ...tones, ...hl }, pointers: [...(left !== undefined ? [{ name: "left", index: left }] : []), ...(right !== undefined ? [{ name: "right", index: right }] : [])] })],
        badges: [],
        stats: [{ label: "Swaps", value: swaps }, { label: "Length", value: n }],
      },
    });
  };
  r.call("reverse", { arr: [...a] });
  snap("enter", [{ type: "call", fn: "reverse" }], ["array:arr"]);
  left = 0;
  snap("init-left", assign("left"), ["pointer:left"]);
  right = n - 1;
  snap("init-right", assign("right"), ["pointer:right"]);
  for (;;) {
    const h = left < right;
    snap("loop", [cmpOp(left, "<", right, h, "left", "right")], ["pointer:left", "pointer:right"]);
    if (!h) break;
    [a[left], a[right]] = [a[right] as number, a[left] as number];
    [ids[left], ids[right]] = [ids[right] as number, ids[left] as number];
    swaps++;
    snap("swap", [{ type: "swap", i: left, j: right }], [`arr[${left}]`, `arr[${right}]`], { [left]: "swap", [right]: "swap" });
    left++;
    snap("move-left", assign("left"), ["pointer:left"]);
    right--;
    snap("move-right", assign("right"), ["pointer:right"]);
  }
  snap("return", [ret([...a])], ["array:arr"]);
  r.ret();
  return r.finish([...a]);
}
