import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { arrayStruct, assign, checkOp, type LoopState, loopVarS, ret, vars } from "../kit";
import type { PairInput } from "../problems/arrays";

export function traceTwoSumHash({ arr: nums, target }: PairInput): Trace {
  const r = new Recorder();
  const n = nums.length;
  const seen = new Map<number, number>();
  let mapDecl = false;
  let i: number | undefined, pyI: number | undefined, iS: LoopState = "none";
  let need: number | undefined, needEnded = false;
  let lookups = 0;
  const snap = (stepId: string, ops: Op[], focus: string[], o: { hl?: Record<number, CellTone>; keyTone?: Record<string, CellTone>; note?: string } = {}) => {
    const entries = [...seen.entries()].map(([key, value]) => ({ key, value }));
    r.step(stepId, {
      vars: vars({
        nums: [[...nums], "int[]"],
        target: [target, "int"],
        seen: [mapDecl ? Object.fromEntries(seen) : undefined, "map<int,int>"],
        i: loopVarS(i, pyI, iS),
        need: [need, "int", { ended: needEnded }],
      }),
      ops,
      focus,
      viz: {
        structures: [
          arrayStruct({ id: "nums", label: "nums", values: [...nums], pointers: iS === "loop" && i !== undefined ? [{ name: "i", index: i }] : [], tones: { ...Object.fromEntries(Array.from({ length: i ?? 0 }, (_, k) => [k, "visited"])), ...(o.hl ?? {}) } }),
          { kind: "hashMap", id: "seen", label: "seen (value → index)", mode: "table", entries, tones: o.keyTone ?? {}, ...(o.note ? { note: o.note } : {}) },
        ],
        badges: [{ label: "target", value: target, tone: "accent" }, ...(need !== undefined && !needEnded ? [{ label: "need", value: need, tone: "muted" as const }] : [])],
        stats: [{ label: "Lookups", value: lookups }, { label: "Stored", value: seen.size }],
      },
    });
  };
  r.call("twoSum", { nums: [...nums], target });
  snap("enter", [{ type: "call", fn: "twoSum" }], ["array:nums", "badge:target"]);
  mapDecl = true;
  snap("init-map", assign("seen"), ["struct:seen"]);
  for (i = 0; ; i++) {
    const holds = i < n;
    iS = holds ? "loop" : "check-fail";
    if (holds) pyI = i;
    if (need !== undefined) needEnded = true;
    snap("loop", [checkOp(`${i} < ${n}`, holds)], holds ? ["pointer:i"] : ["array:nums"]);
    if (!holds) break;
    need = target - (nums[i] as number);
    needEnded = false;
    snap("need", assign("need"), ["badge:need", `nums[${i}]`], { note: `need = ${target} - ${nums[i]} = ${need}` });
    lookups++;
    const has = seen.has(need);
    snap("check", [checkOp(`seen has ${need}`, has)], [`key:seen:${need}`, "struct:seen"], { keyTone: has ? { [String(need)]: "found" } : {}, note: has ? `${need} is in the map (index ${seen.get(need)})` : `${need} is not in the map` });
    if (has) {
      const k = seen.get(need) as number;
      snap("return-found", [ret([k, i])], [`nums[${k}]`, `nums[${i}]`], { hl: { [k]: "found", [i]: "found" }, keyTone: { [String(need)]: "found" } });
      r.ret();
      return r.finish([k, i]);
    }
    const existed = seen.has(nums[i] as number);
    seen.set(nums[i] as number, i);
    snap("store", assign("seen"), [`key:seen:${nums[i]}`], { keyTone: { [String(nums[i])]: "new" }, note: existed ? `${nums[i]} was already a key; its index is updated to ${i}` : `remember ${nums[i]} is at index ${i}` });
  }
  iS = "ended";
  if (need !== undefined) needEnded = true;
  snap("return-none", [ret([])], ["array:nums"]);
  r.ret();
  return r.finish([]);
}
