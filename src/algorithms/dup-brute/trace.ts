import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Pointer, Trace } from "../../engine/types";
import { arrayStruct, checkOp, cmpOp, type LoopState, loopVarS, ret, vars } from "../kit";
import type { ListInput } from "../problems/arrays";

export function traceDupBrute({ arr: nums }: ListInput): Trace {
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
      vars: vars({ nums: [[...nums], "int[]"], i: loopVarS(i, pyI, iS), j: loopVarS(j, pyJ, jS) }),
      ops,
      focus,
      viz: { structures: [arrayStruct({ id: "nums", label: "nums", values: [...nums], pointers, tones: hl })], badges: [], stats: [{ label: "Comparisons", value: checks }, { label: "Array size", value: n }] },
    });
  };
  r.call("containsDuplicate", { nums: [...nums] });
  snap("enter", [{ type: "call", fn: "containsDuplicate" }], ["array:nums"]);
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
      const eq = nums[i] === nums[j];
      snap("check", [cmpOp(nums[i] as number, "==", nums[j] as number, eq, `nums[${i}]`, `nums[${j}]`)], [`nums[${i}]`, `nums[${j}]`], { [i]: "compare", [j]: "compare" });
      if (eq) {
        snap("return-true", [ret(true)], [`nums[${i}]`, `nums[${j}]`], { [i]: "found", [j]: "found" });
        r.ret();
        return r.finish(true);
      }
    }
  }
  iS = "ended";
  jS = j === undefined ? "none" : "ended";
  snap("return-false", [ret(false)], ["array:nums"]);
  r.ret();
  return r.finish(false);
}
