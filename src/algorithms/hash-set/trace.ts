import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { arrayStruct, assign, checkOp, ret, vars } from "../kit";
import type { ListInput } from "../problems/arrays";

export function traceHashSet({ arr: nums }: ListInput): Trace {
  const r = new Recorder();
  const seen: number[] = [];
  let setDecl = false;
  let idx = -1, x: number | undefined, xEnded = false;
  let lookups = 0;
  const snap = (stepId: string, ops: Op[], focus: string[], o: { hl?: Record<number, CellTone>; key?: Record<string, CellTone> } = {}) => {
    const tones: Record<number, CellTone> = {};
    for (let k = 0; k < idx && k < nums.length; k++) tones[k] = "visited";
    r.step(stepId, {
      vars: vars({ nums: [[...nums], "int[]"], seen: [setDecl ? [...seen] : undefined, "set<int>"], x: [x, "int", { ended: xEnded }] }),
      ops,
      focus,
      viz: {
        structures: [
          arrayStruct({ id: "nums", label: "nums", values: [...nums], tones: { ...tones, ...(o.hl ?? {}) }, pointers: !xEnded && x !== undefined && idx < nums.length ? [{ name: "x", index: idx }] : [] }),
          { kind: "hashMap", id: "seen", label: "seen", mode: "table", keysOnly: true, entries: seen.map((k) => ({ key: k, value: null })), tones: o.key ?? {} },
        ],
        badges: [],
        stats: [{ label: "Lookups", value: lookups }, { label: "In set", value: seen.length }],
      },
    });
  };
  r.call("containsDuplicate", { nums: [...nums] });
  snap("enter", [{ type: "call", fn: "containsDuplicate" }], ["array:nums"]);
  setDecl = true;
  snap("init-set", assign("seen"), ["struct:seen"]);
  for (;;) {
    idx++;
    const has = idx < nums.length;
    if (has) {
      x = nums[idx] as number;
      xEnded = false;
    } else xEnded = x !== undefined;
    snap("loop", [checkOp("more values", has)], has ? ["pointer:x"] : ["array:nums"]);
    if (!has) break;
    lookups++;
    const dup = seen.includes(x as number);
    snap("check", [checkOp(`seen has ${x}`, dup)], [`key:seen:${x}`, "struct:seen", `nums[${idx}]`], { hl: { [idx]: "compare" }, key: dup ? { [String(x)]: "found" } : {} });
    if (dup) {
      snap("return-true", [ret(true)], [`nums[${idx}]`, `key:seen:${x}`], { hl: { [idx]: "found" }, key: { [String(x)]: "found" } });
      r.ret();
      return r.finish(true);
    }
    seen.push(x as number);
    snap("add", assign("seen"), [`key:seen:${x}`], { key: { [String(x)]: "new" } });
  }
  snap("return-false", [ret(false)], ["struct:seen"]);
  r.ret();
  return r.finish(false);
}
