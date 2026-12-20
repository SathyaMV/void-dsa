import { Recorder } from "../../engine/recorder";
import type { Op, Trace, VarEntry } from "../../engine/types";
import { checkOp, ret, vars } from "../kit";
import { CallTree } from "../calltree";
import type { NInput } from "../problems/recursion";

export function traceFibRecursive({ n: top }: NInput): Trace {
  const r = new Recorder();
  const ct = new CallTree();
  let calls = 0;
  const counts = new Map<number, number>();
  const snap = (stepId: string, locals: Record<string, VarEntry>, o: Op[], focus: string[]) =>
    r.step(stepId, {
      vars: locals,
      ops: o,
      focus,
      viz: {
        structures: ct.structures(),
        badges: [],
        stats: [{ label: "Calls", value: calls }, { label: "Depth", value: ct.stack.length }, { label: "Repeated calls", value: [...counts.values()].reduce((s, c) => s + Math.max(0, c - 1), 0) }],
      },
    });
  const fib = (n: number): number => {
    r.call("fib", { n });
    const id = ct.push(`fib(${n})`);
    calls++;
    counts.set(n, (counts.get(n) ?? 0) + 1);
    let a: number | undefined, b: number | undefined;
    const L = () => vars({ n: [n, "int"], a: [a, "int"], b: [b, "int"] });
    snap("enter", L(), [{ type: "call", fn: "fib" }], [`node:${id}`]);
    const base = n <= 1;
    snap("base", L(), [checkOp(`${n} <= 1`, base)], [`node:${id}`]);
    if (base) {
      snap("base-return", L(), [ret(n)], [`node:${id}`]);
      ct.pop(String(n), "base");
      r.ret();
      return n;
    }
    snap("call-left", L(), [{ type: "call", fn: "fib" }], [`node:${id}`]);
    a = fib(n - 1);
    snap("call-right", L(), [{ type: "call", fn: "fib" }], [`node:${id}`]);
    b = fib(n - 2);
    snap("combine", L(), [ret(a + b)], [`node:${id}`]);
    ct.pop(String(a + b));
    r.ret();
    return a + b;
  };
  return r.finish(fib(top));
}
