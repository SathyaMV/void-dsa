import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Pointer, Trace, VarEntry } from "../../engine/types";
import type { SearchInput } from "../problems/searching";

/**
 * Instrumented Binary Search. It mirrors the marked lines in code/*, one
 * r.step() per marked line execution, in exactly the order the real code runs.
 */
export function traceBinarySearch({ arr, target }: SearchInput): Trace {
  const r = new Recorder();
  const n = arr.length;
  let left: number | undefined;
  let right: number | undefined;
  let mid: number | undefined;
  /** mid is declared inside the loop body: in JS and Java it goes out of scope when an iteration ends. */
  let midInBlock = false;
  let comparisons = 0;

  const snap = (
    stepId: string,
    opts: { ops?: Op[]; focus?: string[]; compareAt?: number; foundAt?: number } = {},
  ) => {
    const vars: Record<string, VarEntry> = {
      arr: { value: [...arr], kind: "int[]" },
      target: { value: target, kind: "int" },
    };
    if (left !== undefined) vars.left = { value: left, kind: "int" };
    if (right !== undefined) vars.right = { value: right, kind: "int" };
    if (mid !== undefined) vars.mid = { value: mid, kind: "int", ...(midInBlock ? {} : { blockEnded: true }) };

    const tones: Record<number, CellTone> = {};
    if (left !== undefined && right !== undefined) {
      for (let i = 0; i < n; i++) if (i < left || i > right) tones[i] = "eliminated";
    }
    if (mid !== undefined && midInBlock) tones[mid] = "active";
    if (opts.compareAt !== undefined) tones[opts.compareAt] = "compare";
    if (opts.foundAt !== undefined) tones[opts.foundAt] = "found";

    const pointers: Pointer[] = [];
    if (left !== undefined) pointers.push({ name: "left", index: left });
    if (mid !== undefined && midInBlock) pointers.push({ name: "mid", index: mid });
    if (right !== undefined) pointers.push({ name: "right", index: right });

    const hasRange = left !== undefined && right !== undefined && left <= right;
    const space = left !== undefined && right !== undefined ? Math.max(0, right - left + 1) : n;

    r.step(stepId, {
      vars,
      ops: opts.ops ?? [],
      focus: opts.focus ?? [],
      viz: {
        structures: [
          {
            kind: "array",
            id: "arr",
            label: "arr",
            values: [...arr],
            pointers,
            tones,
            ...(hasRange ? { range: [left as number, right as number] as const, rangeLabel: "search space" } : {}),
          },
        ],
        badges: [{ label: "target", value: target, tone: "accent" }],
        stats: [
          { label: "Comparisons", value: comparisons },
          { label: "Search space", value: space },
          { label: "Array size", value: n },
        ],
      },
    });
  };

  r.call("binarySearch", { arr: [...arr], target });
  snap("enter", { ops: [{ type: "call", fn: "binarySearch" }], focus: ["array:arr", "badge:target"] });

  left = 0;
  snap("init-left", { ops: [{ type: "assign", name: "left" }], focus: ["pointer:left"] });

  right = n - 1;
  snap("init-right", { ops: [{ type: "assign", name: "right" }], focus: ["pointer:right"] });

  for (;;) {
    const cond = left <= right;
    midInBlock = false;
    snap("loop-check", {
      ops: [{ type: "compare", left, op: "<=", right, result: cond, leftLabel: "left", rightLabel: "right" }],
      focus: ["pointer:left", "pointer:right", "range:arr"],
    });
    if (!cond) break;

    mid = Math.floor((left + right) / 2);
    midInBlock = true;
    snap("compute-mid", { ops: [{ type: "assign", name: "mid" }, { type: "read", target: "arr", index: mid }], focus: ["pointer:mid", `arr[${mid}]`] });

    const value = arr[mid] as number;
    comparisons++;
    const found = value === target;
    snap("check-found", {
      ops: [{ type: "compare", left: value, op: "==", right: target, result: found, leftLabel: `arr[${mid}]`, rightLabel: "target" }],
      focus: [`arr[${mid}]`, "badge:target"],
      compareAt: mid,
    });
    if (found) {
      snap("return-found", { ops: [{ type: "return", value: mid }], focus: [`arr[${mid}]`, "pointer:mid"], foundAt: mid });
      r.ret();
      return r.finish(mid);
    }

    comparisons++;
    const less = value < target;
    snap("check-less", {
      ops: [{ type: "compare", left: value, op: "<", right: target, result: less, leftLabel: `arr[${mid}]`, rightLabel: "target" }],
      focus: [`arr[${mid}]`, "badge:target"],
      compareAt: mid,
    });
    if (less) {
      left = mid + 1;
      snap("move-left", { ops: [{ type: "assign", name: "left" }], focus: ["pointer:left", "range:arr"] });
    } else {
      right = mid - 1;
      snap("move-right", { ops: [{ type: "assign", name: "right" }], focus: ["pointer:right", "range:arr"] });
    }
  }

  snap("return-not-found", { ops: [{ type: "return", value: -1 }], focus: ["array:arr", "badge:target"] });
  r.ret();
  return r.finish(-1);
}
