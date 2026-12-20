import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { arrayStruct, assign, checkOp, type LoopState, loopVarS, ret, vars } from "../kit";
import type { NInput } from "../problems/recursion";

export function traceFibTabulation({ n }: NInput): Trace {
  const r = new Recorder();
  let dp: number[] | undefined;
  let i: number | undefined, pyI: number | undefined, iS: LoopState = "none";
  let adds = 0;
  const snap = (stepId: string, o: Op[], focus: string[], tones: Record<number, CellTone> = {}) =>
    r.step(stepId, {
      vars: vars({ n: [n, "int"], dp: [dp ? [...dp] : undefined, "int[]"], i: loopVarS(i, pyI, iS) }),
      ops: o,
      focus,
      viz: {
        structures: dp ? [arrayStruct({ id: "dp", label: "dp (dp[i] = fib(i))", values: [...dp], tones: { ...Object.fromEntries(dp.map((_, k) => [k, k <= Math.max(1, (i ?? 2) - 1) ? "sorted" : "default"])), ...tones }, pointers: iS === "loop" && i !== undefined ? [{ name: "i", index: i }] : [] })] : [],
        badges: [],
        stats: [{ label: "Additions", value: adds }, { label: "Table size", value: dp?.length ?? 0 }],
      },
    });
  r.call("fib", { n });
  snap("enter", [{ type: "call", fn: "fib" }], []);
  const base = n <= 1;
  snap("base", [checkOp(`${n} <= 1`, base)], []);
  if (base) {
    snap("base-return", [ret(n)], []);
    r.ret();
    return r.finish(n);
  }
  dp = new Array(n + 1).fill(0);
  snap("init-dp", assign("dp"), ["array:dp"]);
  dp[1] = 1;
  snap("seed", assign("dp"), ["dp[1]"], { 1: "new" });
  for (i = 2; ; i++) {
    const h = i <= n;
    iS = h ? "loop" : "check-fail";
    if (h) pyI = i;
    snap("loop", [checkOp(`${i} <= ${n}`, h)], h ? ["pointer:i"] : ["array:dp"]);
    if (!h) break;
    dp[i] = (dp[i - 1] as number) + (dp[i - 2] as number);
    adds++;
    snap("fill", assign("dp"), [`dp[${i}]`, `dp[${i - 1}]`, `dp[${i - 2}]`], { [i]: "new", [i - 1]: "compare", [i - 2]: "compare" });
  }
  iS = "ended";
  snap("return", [ret(dp[n] as number)], [`dp[${n}]`], { [n]: "found" });
  r.ret();
  return r.finish(dp[n] as number);
}
