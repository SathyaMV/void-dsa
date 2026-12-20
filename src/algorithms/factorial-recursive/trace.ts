import { Recorder } from "../../engine/recorder";
import type { Op, Trace, VarEntry } from "../../engine/types";
import { checkOp, ret, vars } from "../kit";
import { CallTree } from "../calltree";
import type { NInput } from "../problems/recursion";

export function traceFactorialRecursive({ n: top }: NInput): Trace {
  const r = new Recorder();
  const ct = new CallTree();
  let calls = 0, maxDepth = 0;
  const snap = (stepId: string, locals: Record<string, VarEntry>, o: Op[], focus: string[]) =>
    r.step(stepId, {
      vars: locals,
      ops: o,
      focus,
      viz: { structures: ct.structures("calls"), badges: [], stats: [{ label: "Calls", value: calls }, { label: "Depth", value: ct.stack.length }, { label: "Max depth", value: maxDepth }] },
    });
  const fact = (n: number): number => {
    r.call("factorial", { n });
    const id = ct.push(`f(${n})`);
    calls++;
    maxDepth = Math.max(maxDepth, ct.stack.length);
    let sub: number | undefined;
    const L = () => vars({ n: [n, "int"], sub: [sub, "int"] });
    snap("enter", L(), [{ type: "call", fn: "factorial" }], [`node:${id}`]);
    const base = n <= 1;
    snap("base", L(), [checkOp(`${n} <= 1`, base)], [`node:${id}`]);
    if (base) {
      snap("base-return", L(), [ret(1)], [`node:${id}`]);
      ct.pop("1", "base");
      r.ret();
      return 1;
    }
    snap("recurse", L(), [{ type: "call", fn: "factorial" }], [`node:${id}`]);
    sub = fact(n - 1);
    const out = n * sub;
    snap("combine", L(), [ret(out)], [`node:${id}`]);
    ct.pop(String(out));
    r.ret();
    return out;
  };
  return r.finish(fact(top));
}
