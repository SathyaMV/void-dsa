import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { arrayStruct, assign, checkOp, type LoopState, loopVarS, ret, vars } from "../kit";
import type { CoinInput } from "../problems/recursion";

export function traceCoinGreedy({ coins, amount }: CoinInput): Trace {
  const r = new Recorder();
  let ordered: number[] | undefined;
  let count: number | undefined, remaining: number | undefined;
  let k: number | undefined, pyK: number | undefined, kS: LoopState = "none";
  const taken: number[] = [];
  const snap = (stepId: string, o: Op[], focus: string[], hl: Record<number, CellTone> = {}) =>
    r.step(stepId, {
      vars: vars({ coins: [[...coins], "int[]"], amount: [amount, "int"], ordered: [ordered ? [...ordered] : undefined, "int[]"], count: [count, "int"], remaining: [remaining, "int"], k: loopVarS(k, pyK, kS) }),
      ops: o,
      focus,
      viz: {
        structures: [
          arrayStruct({ id: "ordered", label: "coins (sorted)", values: ordered ? [...ordered] : [...coins], tones: hl, pointers: kS === "loop" && k !== undefined ? [{ name: "k", index: k }] : [] }),
          arrayStruct({ id: "taken", label: "coins taken", values: [...taken], emptyText: "none yet" }),
        ],
        badges: [...(remaining !== undefined ? [{ label: "remaining", value: remaining, tone: "accent" as const }] : []), ...(count !== undefined ? [{ label: "count", value: count, tone: "success" as const }] : [])],
        stats: [{ label: "Coins used", value: taken.length }, { label: "Amount", value: amount }],
      },
    });
  r.call("minCoins", { coins: [...coins], amount });
  snap("enter", [{ type: "call", fn: "minCoins" }], []);
  ordered = [...coins].sort((a, b) => a - b);
  snap("sort", assign("ordered"), ["array:ordered"]);
  count = 0;
  snap("init-count", assign("count"), ["badge:count"]);
  remaining = amount;
  snap("init-remaining", assign("remaining"), ["badge:remaining"]);
  for (k = ordered.length - 1; ; k--) {
    const h = k >= 0;
    kS = h ? "loop" : "check-fail";
    if (h) pyK = k;
    snap("loop", [checkOp(`${k} >= 0`, h)], h ? ["pointer:k"] : []);
    if (!h) break;
    for (;;) {
      const fits = remaining >= (ordered[k] as number);
      snap("fit", [checkOp(`${remaining} >= ${ordered[k]}`, fits)], [`ordered[${k}]`, "badge:remaining"], { [k]: fits ? "found" : "eliminated" });
      if (!fits) break;
      remaining -= ordered[k] as number;
      taken.push(ordered[k] as number);
      snap("take", assign("remaining"), ["badge:remaining", `taken[${taken.length - 1}]`], { [k]: "found" });
      count++;
      snap("count", assign("count"), ["badge:count"]);
    }
  }
  kS = "ended";
  const res = remaining === 0 ? count : -1;
  snap("return", [ret(res)], ["badge:count"]);
  r.ret();
  return r.finish(res);
}
