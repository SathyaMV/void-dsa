import { Recorder } from "../../engine/recorder";
import type { Op, Trace } from "../../engine/types";
import { assign, checkOp, type LoopState, loopVarS, ret, vars } from "../kit";
import type { NInput } from "../problems/recursion";

export function traceFactorialIterative({ n }: NInput): Trace {
  const r = new Recorder();
  let result: number | undefined;
  let i: number | undefined, pyI: number | undefined, iS: LoopState = "none";
  const factors: number[] = [];
  let mults = 0;
  const snap = (stepId: string, o: Op[], focus: string[]) =>
    r.step(stepId, {
      vars: vars({ n: [n, "int"], result: [result, "int"], i: loopVarS(i, pyI, iS) }),
      ops: o,
      focus,
      viz: {
        structures: [{ kind: "array", id: "factors", label: "factors multiplied so far", values: [1, ...factors], pointers: [], tones: factors.length ? { [factors.length]: "new" } : {} }],
        badges: result !== undefined ? [{ label: "result", value: result, tone: "success" }] : [],
        stats: [{ label: "Multiplications", value: mults }, { label: "n", value: n }],
      },
    });
  r.call("factorial", { n });
  snap("enter", [{ type: "call", fn: "factorial" }], []);
  result = 1;
  snap("init", assign("result"), ["badge:result"]);
  for (i = 2; ; i++) {
    const h = i <= n;
    iS = h ? "loop" : "check-fail";
    if (h) pyI = i;
    snap("loop", [checkOp(`${i} <= ${n}`, h)], []);
    if (!h) break;
    result *= i;
    factors.push(i);
    mults++;
    snap("multiply", assign("result"), ["badge:result", `factors[${factors.length}]`]);
  }
  iS = "ended";
  snap("return", [ret(result)], ["badge:result"]);
  r.ret();
  return r.finish(result);
}
