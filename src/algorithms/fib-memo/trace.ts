import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace, VarEntry } from "../../engine/types";
import { assign, checkOp, ret, vars } from "../kit";
import { CallTree } from "../calltree";
import type { NInput } from "../problems/recursion";

export function traceFibMemo({ n: top }: NInput): Trace {
  const r = new Recorder();
  const ct = new CallTree();
  let memo: Map<number, number> | undefined;
  let calls = 0, hits = 0;
  const snap = (stepId: string, locals: Record<string, VarEntry>, o: Op[], focus: string[], keyTone: Record<string, CellTone> = {}) =>
    r.step(stepId, {
      vars: { ...locals, ...vars({ memo: [memo ? Object.fromEntries(memo) : undefined, "map<int,int>"] }) },
      ops: o,
      focus,
      viz: {
        structures: [...ct.structures(), ...(memo ? [{ kind: "hashMap" as const, id: "memo", label: "memo (n → fib(n))", mode: "table" as const, entries: [...memo.entries()].sort((x, y) => x[0] - y[0]).map(([key, value]) => ({ key, value })), tones: keyTone }] : [])],
        badges: [],
        stats: [{ label: "Calls", value: calls }, { label: "Memo hits", value: hits }, { label: "Depth", value: ct.stack.length }],
      },
    });
  const fib = (n: number): number => {
    r.call("fib", { n });
    const id = ct.push(`fib(${n})`);
    calls++;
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
    const has = memo!.has(n);
    snap("check-memo", L(), [checkOp(`memo has ${n}`, has)], [`key:memo:${n}`, "struct:memo"], has ? { [String(n)]: "found" } : {});
    if (has) {
      hits++;
      const v = memo!.get(n) as number;
      snap("memo-hit", L(), [ret(v)], [`key:memo:${n}`], { [String(n)]: "found" });
      ct.pop(String(v), "memo");
      r.ret();
      return v;
    }
    snap("call-left", L(), [{ type: "call", fn: "fib" }], [`node:${id}`]);
    a = fib(n - 1);
    snap("call-right", L(), [{ type: "call", fn: "fib" }], [`node:${id}`]);
    b = fib(n - 2);
    memo!.set(n, a + b);
    snap("store", L(), assign("memo"), [`key:memo:${n}`], { [String(n)]: "new" });
    snap("combine", L(), [ret(a + b)], [`node:${id}`]);
    ct.pop(String(a + b));
    r.ret();
    return a + b;
  };
  r.call("fibMemo", { n: top });
  let answer: number | undefined;
  const D = () => vars({ n: [top, "int"], answer: [answer, "int"] });
  snap("start", D(), [{ type: "call", fn: "fibMemo" }], []);
  memo = new Map();
  snap("init-memo", D(), assign("memo"), ["struct:memo"]);
  snap("call", D(), [{ type: "call", fn: "fib" }], []);
  answer = fib(top);
  snap("return", D(), [ret(answer)], []);
  r.ret();
  return r.finish(answer);
}
