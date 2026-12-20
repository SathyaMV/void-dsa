import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { arrayStruct, assign, checkOp, type LoopState, loopVarS, ret, vars } from "../kit";
import type { CoinInput } from "../problems/recursion";

export function traceCoinDp({ coins, amount }: CoinInput): Trace {
  const r = new Recorder();
  let dp: number[] | undefined;
  let a: number | undefined, pyA: number | undefined, aS: LoopState = "none";
  let c: number | undefined, cLive = false, cIdx = -1;
  let checks = 0;
  const show = (x: number) => (x > amount ? "∞" : x);
  const snap = (stepId: string, o: Op[], focus: string[], hl: Record<number, CellTone> = {}) =>
    r.step(stepId, {
      vars: vars({ coins: [[...coins], "int[]"], amount: [amount, "int"], dp: [dp ? [...dp] : undefined, "int[]"], a: loopVarS(a, pyA, aS), c: [c, "int", { ended: !cLive }] }),
      ops: o,
      focus,
      viz: {
        structures: [
          arrayStruct({ id: "coins", label: "coins", values: [...coins], tones: cLive && cIdx >= 0 ? { [cIdx]: "compare" } : {}, pointers: cLive && cIdx >= 0 ? [{ name: "c", index: cIdx }] : [] }),
          ...(dp
            ? [arrayStruct({ id: "dp", label: `dp[x] = fewest coins for amount x (∞ = ${amount + 1}, not reachable yet)`, values: dp.map(show), indexLabels: dp.map((_, k) => `${k}`), tones: { ...Object.fromEntries(dp.map((_, k) => [k, a !== undefined && k < a ? "sorted" : "default"])), ...hl }, pointers: aS === "loop" && a !== undefined ? [{ name: "a", index: a }] : [] })]
            : []),
        ],
        badges: [],
        stats: [{ label: "Checks", value: checks }, { label: "Table size", value: amount + 1 }],
      },
    });
  r.call("minCoins", { coins: [...coins], amount });
  snap("enter", [{ type: "call", fn: "minCoins" }], []);
  dp = new Array(amount + 1).fill(amount + 1);
  snap("init-dp", assign("dp"), ["array:dp"]);
  dp[0] = 0;
  snap("base", assign("dp"), ["dp[0]"], { 0: "new" });
  for (a = 1; ; a++) {
    const h = a <= amount;
    aS = h ? "loop" : "check-fail";
    if (h) pyA = a;
    cLive = false;
    snap("outer", [checkOp(`${a} <= ${amount}`, h)], h ? ["pointer:a"] : ["array:dp"]);
    if (!h) break;
    for (cIdx = 0; ; cIdx++) {
      const more = cIdx < coins.length;
      if (more) {
        c = coins[cIdx] as number;
        cLive = true;
      } else cLive = false;
      snap("inner", [checkOp("more coins", more)], more ? ["pointer:c"] : ["pointer:a"]);
      if (!more) break;
      checks++;
      const fits = (c as number) <= a;
      const better = fits && (dp[a - (c as number)] as number) + 1 < (dp[a] as number);
      snap("check", [checkOp(fits ? `${c} <= ${a} && dp[${a - (c as number)}] + 1 < dp[${a}]` : `${c} <= ${a}`, better)], fits ? [`dp[${a - (c as number)}]`, `dp[${a}]`] : ["pointer:c"], fits ? { [a - (c as number)]: "compare", [a]: "active" } : { [a]: "active" });
      if (better) {
        dp[a] = (dp[a - (c as number)] as number) + 1;
        snap("update", assign("dp"), [`dp[${a}]`], { [a]: "new", [a - (c as number)]: "compare" });
      }
    }
  }
  aS = "ended";
  const res = (dp[amount] as number) > amount ? -1 : (dp[amount] as number);
  snap("return", [ret(res)], [`dp[${amount}]`], { [amount]: res === -1 ? "removed" : "found" });
  r.ret();
  return r.finish(res);
}
