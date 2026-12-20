import { Recorder } from "../../engine/recorder";
import type { CellTone, Trace } from "../../engine/types";
import { arrayStruct, assign, ret, vars } from "../kit";
import type { StringInput } from "../problems/arrays";

export function tracePalindromeReverse({ s }: StringInput): Trace {
  const r = new Recorder();
  const chars = [...s];
  let rev: string | undefined;
  let work = 0;
  const snap = (stepId: string, ops: Parameters<Recorder["step"]>[1]["ops"], focus: string[], tones: { s?: Record<number, CellTone>; rev?: Record<number, CellTone> } = {}) =>
    r.step(stepId, {
      vars: vars({ s: [s, "string"], rev: [rev, "string"] }),
      ops: ops ?? [],
      focus,
      viz: {
        structures: [arrayStruct({ id: "s", label: "s", values: chars, tones: tones.s ?? {} }), arrayStruct({ id: "rev", label: "rev", values: rev ? [...rev] : [], tones: tones.rev ?? {}, emptyText: "not created yet" })],
        badges: [],
        stats: [{ label: "Char operations", value: work }, { label: "Extra chars stored", value: rev?.length ?? 0 }],
      },
    });
  r.call("isPalindrome", { s });
  snap("enter", [{ type: "call", fn: "isPalindrome" }], ["array:s"]);
  rev = [...s].reverse().join("");
  work += s.length;
  snap("reverse", assign("rev"), ["array:rev"]);
  const same = s === rev;
  // A string comparison stops at the first mismatch.
  const mismatch = chars.findIndex((c, k) => c !== rev![k]);
  work += mismatch === -1 ? s.length : mismatch + 1;
  const tones: Record<number, CellTone> = {};
  for (let k = 0; k < chars.length; k++) tones[k] = mismatch === -1 || k < mismatch ? "found" : k === mismatch ? "removed" : "default";
  snap("compare", [ret(same), { type: "check", text: `s == rev`, result: same }], ["array:s", "array:rev"], { s: tones, rev: tones });
  r.ret();
  return r.finish(same);
}
