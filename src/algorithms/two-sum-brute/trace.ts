import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Pointer, Trace } from "../../engine/types";
import { arrayStruct, checkOp, cmpOp, type LoopState, loopVarS, ret, vars } from "../kit";
import type { PairInput } from "../problems/arrays";

export function traceTwoSumBrute({ arr: nums, target }: PairInput): Trace {
  const r = new Recorder();
  const n = nums.length;
  let i: number | undefined, pyI: number | undefined, iS: LoopState = "none";
  let j: number | undefined, pyJ: number | undefined, jS: LoopState = "none";
  let checks = 0;
  const snap = (stepId: string, ops: Op[], focus: string[], hl: Record<number, CellTone> = {}) => {
    const pointers: Pointer[] = [];
    if (iS === "loop" && i !== undefined) pointers.push({ name: "i", index: i });
    if (jS === "loop" && j !== undefined) pointers.push({ name: "j", index: j });
    r.step(stepId, {
      vars: vars({ nums: [[...nums], "int[]"], target: [target, "int"], i: loopVarS(i, pyI, iS), j: loopVarS(j, pyJ, jS) }),
      ops,
      focus,
      viz: {
        structures: [arrayStruct({ id: "nums", label: "nums", values: [...nums], pointers, tones: hl })],
        badges: [{ label: "target", value: target, tone: "accent" }],
        stats: [{ label: "Pairs checked", value: checks }, { label: "Array size", value: n }],
      },
    });
  };
  r.call("twoSum", { nums: [...nums], target });
  snap("enter", [{ type: "call", fn: "twoSum" }], ["array:nums", "badge:target"]);
  for (i = 0; ; i++) {
    const hi = i < n;
    iS = hi ? "loop" : "check-fail";
    if (hi) pyI = i;
    if (j !== undefined) jS = "ended";
    snap("outer", [checkOp(`${i} < ${n}`, hi)], hi ? ["pointer:i"] : ["array:nums"]);
    if (!hi) break;
    for (j = i + 1; ; j++) {
      const hj = j < n;
      jS = hj ? "loop" : "check-fail";
      if (hj) pyJ = j;
      snap("inner", [checkOp(`${j} < ${n}`, hj)], hj ? ["pointer:j"] : ["pointer:i"]);
      if (!hj) break;
      checks++;
      const sum = (nums[i] as number) + (nums[j] as number);
      const hit = sum === target;
      snap("check", [cmpOp(sum, "==", target, hit, `nums[${i}] + nums[${j}]`, "target")], [`nums[${i}]`, `nums[${j}]`, "badge:target"], { [i]: "compare", [j]: "compare" });
      if (hit) {
        snap("return-found", [ret([i, j])], [`nums[${i}]`, `nums[${j}]`], { [i]: "found", [j]: "found" });
        r.ret();
        return r.finish([i, j]);
      }
    }
  }
  iS = "ended";
  jS = j === undefined ? "none" : "ended";
  snap("return-none", [ret([])], ["array:nums"]);
  r.ret();
  return r.finish([]);
}
