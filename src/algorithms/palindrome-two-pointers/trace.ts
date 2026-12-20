import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { arrayStruct, assign, cmpOp, ret, vars } from "../kit";
import type { StringInput } from "../problems/arrays";

export function tracePalindromeTwoPointers({ s }: StringInput): Trace {
  const r = new Recorder();
  const chars = [...s];
  const n = chars.length;
  let left: number | undefined, right: number | undefined;
  let work = 0;
  const snap = (stepId: string, ops: Op[], focus: string[], hl: Record<number, CellTone> = {}) => {
    const tones: Record<number, CellTone> = {};
    if (left !== undefined && right !== undefined) for (let k = 0; k < n; k++) if (k < left || k > right) tones[k] = "found";
    r.step(stepId, {
      vars: vars({ s: [s, "string"], left: [left, "int"], right: [right, "int"] }),
      ops,
      focus,
      viz: {
        structures: [arrayStruct({ id: "s", label: "s", values: chars, tones: { ...tones, ...hl }, pointers: [...(left !== undefined ? [{ name: "left", index: left }] : []), ...(right !== undefined ? [{ name: "right", index: right }] : [])] })],
        badges: [],
        stats: [{ label: "Char operations", value: work }, { label: "Extra chars stored", value: 0 }],
      },
    });
  };
  r.call("isPalindrome", { s });
  snap("enter", [{ type: "call", fn: "isPalindrome" }], ["array:s"]);
  left = 0;
  snap("init-left", assign("left"), ["pointer:left"]);
  right = n - 1;
  snap("init-right", assign("right"), ["pointer:right"]);
  for (;;) {
    const h = left < right;
    snap("loop", [cmpOp(left, "<", right, h, "left", "right")], ["pointer:left", "pointer:right"]);
    if (!h) break;
    work += 2;
    const diff = chars[left] !== chars[right];
    snap("check", [cmpOp(chars[left] as string, "!=", chars[right] as string, diff, `s[${left}]`, `s[${right}]`)], [`s[${left}]`, `s[${right}]`], { [left]: "compare", [right]: "compare" });
    if (diff) {
      snap("return-false", [ret(false)], [`s[${left}]`, `s[${right}]`], { [left]: "removed", [right]: "removed" });
      r.ret();
      return r.finish(false);
    }
    left++;
    snap("move-left", assign("left"), ["pointer:left"]);
    right--;
    snap("move-right", assign("right"), ["pointer:right"]);
  }
  snap("return-true", [ret(true)], ["array:s"]);
  r.ret();
  return r.finish(true);
}
