import { Recorder } from "../../engine/recorder";
import type { Op, Trace } from "../../engine/types";
import { arrayStruct, assign, checkOp, type LoopState, loopVarS, ret, vars } from "../kit";
import type { NInput } from "../problems/recursion";

export function traceFibOptimized({ n }: NInput): Trace {
  const r = new Recorder();
  let prev: number | undefined, curr: number | undefined, nxt: number | undefined, nxtEnded = false;
  let i: number | undefined, pyI: number | undefined, iS: LoopState = "none";
  let adds = 0;
  const window = () => [prev, curr, ...(nxt !== undefined && !nxtEnded ? [nxt] : [])].filter((x): x is number => x !== undefined);
  const snap = (stepId: string, o: Op[], focus: string[]) =>
    r.step(stepId, {
      vars: vars({ n: [n, "int"], prev: [prev, "int"], curr: [curr, "int"], i: loopVarS(i, pyI, iS), nxt: [nxt, "int", { ended: nxtEnded }] }),
      ops: o,
      focus,
      viz: {
        structures: [arrayStruct({ id: "vars", label: "the only values we keep", values: window(), indexLabels: ["prev", "curr", "nxt"].slice(0, window().length), tones: nxt !== undefined && !nxtEnded ? { 2: "new" } : {} })],
        badges: i !== undefined && iS === "loop" ? [{ label: "computing fib", value: i, tone: "accent" }] : [],
        stats: [{ label: "Additions", value: adds }, { label: "Stored values", value: 3 }],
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
  prev = 0;
  snap("init-prev", assign("prev"), ["vars[0]"]);
  curr = 1;
  snap("init-curr", assign("curr"), ["vars[1]"]);
  for (i = 2; ; i++) {
    const h = i <= n;
    iS = h ? "loop" : "check-fail";
    if (h) pyI = i;
    if (nxt !== undefined) nxtEnded = true;
    snap("loop", [checkOp(`${i} <= ${n}`, h)], []);
    if (!h) break;
    nxt = prev + curr;
    nxtEnded = false;
    adds++;
    snap("compute", assign("nxt"), ["vars[2]"]);
    prev = curr;
    snap("shift-prev", assign("prev"), ["vars[0]"]);
    curr = nxt;
    snap("shift-curr", assign("curr"), ["vars[1]"]);
  }
  iS = "ended";
  if (nxt !== undefined) nxtEnded = true;
  snap("return", [ret(curr)], ["vars[1]"]);
  r.ret();
  return r.finish(curr);
}
