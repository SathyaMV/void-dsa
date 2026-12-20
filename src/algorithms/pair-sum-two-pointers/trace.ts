import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { arrayStruct, assign, cmpOp, ret, vars } from "../kit";
import type { PairInput } from "../problems/arrays";

export function tracePairSum({ arr, target }: PairInput): Trace {
  const r = new Recorder();
  const n = arr.length;
  let left: number | undefined, right: number | undefined, sum: number | undefined, sumEnded = false;
  let checks = 0;
  const snap = (stepId: string, ops: Op[], focus: string[], hl: Record<number, CellTone> = {}) => {
    const tones: Record<number, CellTone> = {};
    if (left !== undefined && right !== undefined) for (let k = 0; k < n; k++) if (k < left || k > right) tones[k] = "eliminated";
    r.step(stepId, {
      vars: vars({ arr: [[...arr], "int[]"], target: [target, "int"], left: [left, "int"], right: [right, "int"], total: [sum, "int", { ended: sumEnded }] }),
      ops,
      focus,
      viz: {
        structures: [
          arrayStruct({
            id: "arr",
            label: "arr",
            values: [...arr],
            pointers: [...(left !== undefined ? [{ name: "left", index: left }] : []), ...(right !== undefined ? [{ name: "right", index: right }] : [])],
            tones: { ...tones, ...hl },
            ...(left !== undefined && right !== undefined && left <= right ? { range: [left, right] as const, rangeLabel: "still possible" } : {}),
          }),
        ],
        badges: [{ label: "target", value: target, tone: "accent" }, ...(sum !== undefined && !sumEnded ? [{ label: "total", value: sum, tone: "muted" as const }] : [])],
        stats: [{ label: "Pairs checked", value: checks }, { label: "Array size", value: n }],
      },
    });
  };
  r.call("pairSum", { arr: [...arr], target });
  snap("enter", [{ type: "call", fn: "pairSum" }], ["array:arr", "badge:target"]);
  left = 0;
  snap("init-left", assign("left"), ["pointer:left"]);
  right = n - 1;
  snap("init-right", assign("right"), ["pointer:right"]);
  for (;;) {
    const holds = left < right;
    if (sum !== undefined) sumEnded = true;
    snap("loop", [cmpOp(left, "<", right, holds, "left", "right")], ["pointer:left", "pointer:right"]);
    if (!holds) break;
    sum = (arr[left] as number) + (arr[right] as number);
    sumEnded = false;
    checks++;
    snap("total", assign("total"), [`arr[${left}]`, `arr[${right}]`, "badge:total"], { [left]: "compare", [right]: "compare" });
    const eq = sum === target;
    snap("check-equal", [cmpOp(sum, "==", target, eq, "total", "target")], ["badge:total", "badge:target"], { [left]: "compare", [right]: "compare" });
    if (eq) {
      snap("return-found", [ret([left, right])], [`arr[${left}]`, `arr[${right}]`], { [left]: "found", [right]: "found" });
      r.ret();
      return r.finish([left, right]);
    }
    const less = sum < target;
    snap("check-less", [cmpOp(sum, "<", target, less, "total", "target")], ["badge:total", "badge:target"]);
    if (less) {
      left++;
      snap("move-left", assign("left"), ["pointer:left"]);
    } else {
      right--;
      snap("move-right", assign("right"), ["pointer:right"]);
    }
  }
  if (sum !== undefined) sumEnded = true;
  snap("return-none", [ret([])], ["array:arr"]);
  r.ret();
  return r.finish([]);
}
