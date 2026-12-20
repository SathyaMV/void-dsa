import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { arrayStruct, assign, checkOp, type LoopState, loopVarS, ret, vars } from "../kit";
import type { RangeInput } from "../problems/arrays";

export function tracePrefixSum({ arr, queries }: RangeInput): Trace {
  const r = new Recorder();
  const n = arr.length;
  let prefix: number[] | undefined, answers: number[] | undefined;
  let i: number | undefined, pyI: number | undefined, iS: LoopState = "none";
  let l: number | undefined, rr: number | undefined, qEnded = false, qIdx = -1;
  let ops = 0;
  const snap = (stepId: string, o: Op[], focus: string[], hl: { arr?: Record<number, CellTone>; prefix?: Record<number, CellTone> } = {}) => {
    const active = !qEnded && l !== undefined && rr !== undefined;
    r.step(stepId, {
      vars: vars({
        arr: [[...arr], "int[]"],
        queries: [queries.map((q) => [...q]), "int[][]"],
        prefix: [prefix ? [...prefix] : undefined, "int[]"],
        i: loopVarS(i, pyI, iS),
        answers: [answers ? [...answers] : undefined, "list<int>"],
        l: [l, "int", { ended: qEnded }],
        r: [rr, "int", { ended: qEnded }],
      }),
      ops: o,
      focus,
      viz: {
        structures: [
          arrayStruct({ id: "arr", label: "arr", values: [...arr], tones: hl.arr ?? {}, pointers: iS === "loop" && i !== undefined ? [{ name: "i", index: i }] : [], ...(active ? { range: [l as number, rr as number] as const, rangeLabel: `query ${l}..${rr}` } : {}) }),
          arrayStruct({ id: "prefix", label: "prefix (prefix[i] = sum of first i values)", values: prefix ? [...prefix] : [], tones: hl.prefix ?? {}, emptyText: "not created yet" }),
          arrayStruct({ id: "answers", label: "answers", values: answers ? [...answers] : [], emptyText: answers ? "empty" : "not created yet" }),
        ],
        badges: active ? [{ label: "query", value: `${l}..${rr}`, tone: "accent" }] : [],
        stats: [{ label: "Additions", value: ops }, { label: "Queries", value: queries.length }],
      },
    });
  };
  r.call("rangeSums", { arr: [...arr], queries: queries.map((q) => [...q]) });
  snap("enter", [{ type: "call", fn: "rangeSums" }], ["array:arr"]);
  prefix = new Array(n + 1).fill(0);
  snap("init-prefix", assign("prefix"), ["array:prefix"]);
  for (i = 0; ; i++) {
    const h = i < n;
    iS = h ? "loop" : "check-fail";
    if (h) pyI = i;
    snap("build-loop", [checkOp(`${i} < ${n}`, h)], h ? ["pointer:i"] : ["array:prefix"]);
    if (!h) break;
    prefix[i + 1] = (prefix[i] as number) + (arr[i] as number);
    ops++;
    snap("build", assign("prefix"), [`prefix[${i + 1}]`, `prefix[${i}]`, `arr[${i}]`], { arr: { [i]: "compare" }, prefix: { [i]: "compare", [i + 1]: "new" } });
  }
  iS = "ended";
  answers = [];
  snap("init-answers", assign("answers"), ["array:answers"]);
  for (;;) {
    qIdx++;
    const q = queries[qIdx];
    if (q) {
      [l, rr] = q;
      qEnded = false;
    } else qEnded = l !== undefined;
    snap("loop", [checkOp(q ? `next query ${q[0]}..${q[1]}` : "more queries", !!q)], q ? ["range:arr"] : ["array:answers"]);
    if (!q) break;
    answers.push((prefix[(rr as number) + 1] as number) - (prefix[l as number] as number));
    ops++;
    snap("answer", assign("answers"), [`prefix[${(rr as number) + 1}]`, `prefix[${l}]`], { prefix: { [(rr as number) + 1]: "found", [l as number]: "removed" } });
  }
  snap("return", [ret([...answers])], ["array:answers"]);
  r.ret();
  return r.finish([...answers]);
}
