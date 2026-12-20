import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { arrayStruct, assign, checkOp, type LoopState, loopVarS, ret, vars } from "../kit";
import type { RangeInput } from "../problems/arrays";

export function traceRangeBrute({ arr, queries }: RangeInput): Trace {
  const r = new Recorder();
  let answers: number[] | undefined;
  let l: number | undefined, rr: number | undefined, qEnded = false, qIdx = -1;
  let total: number | undefined, totalEnded = false;
  let i: number | undefined, pyI: number | undefined, iS: LoopState = "none";
  let adds = 0;
  const snap = (stepId: string, ops: Op[], focus: string[], hl: Record<number, CellTone> = {}) => {
    const active = !qEnded && l !== undefined && rr !== undefined;
    r.step(stepId, {
      vars: vars({
        arr: [[...arr], "int[]"],
        queries: [queries.map((q) => [...q]), "int[][]"],
        answers: [answers ? [...answers] : undefined, "list<int>"],
        l: [l, "int", { ended: qEnded }],
        r: [rr, "int", { ended: qEnded }],
        total: [total, "int", { ended: totalEnded }],
        i: loopVarS(i, pyI, iS),
      }),
      ops,
      focus,
      viz: {
        structures: [
          arrayStruct({ id: "arr", label: "arr", values: [...arr], tones: hl, pointers: iS === "loop" && i !== undefined ? [{ name: "i", index: i }] : [], ...(active ? { range: [l as number, rr as number] as const, rangeLabel: `query ${l}..${rr}` } : {}) }),
          arrayStruct({ id: "answers", label: "answers", values: answers ? [...answers] : [], emptyText: answers ? "empty" : "not created yet" }),
        ],
        badges: [...(active ? [{ label: "query", value: `${l}..${rr}`, tone: "accent" as const }] : []), ...(total !== undefined && !totalEnded ? [{ label: "total", value: total, tone: "muted" as const }] : [])],
        stats: [{ label: "Additions", value: adds }, { label: "Queries", value: queries.length }, { label: "Answered", value: answers?.length ?? 0 }],
      },
    });
  };
  r.call("rangeSums", { arr: [...arr], queries: queries.map((q) => [...q]) });
  snap("enter", [{ type: "call", fn: "rangeSums" }], ["array:arr"]);
  answers = [];
  snap("init-answers", assign("answers"), ["array:answers"]);
  for (;;) {
    qIdx++;
    const q = queries[qIdx];
    if (i !== undefined) iS = "ended";
    if (total !== undefined) totalEnded = true;
    if (q) {
      [l, rr] = q;
      qEnded = false;
    } else qEnded = l !== undefined;
    snap("loop", [checkOp(q ? `next query ${q[0]}..${q[1]}` : "more queries", !!q)], q ? ["range:arr", "badge:query"] : ["array:answers"]);
    if (!q) break;
    total = 0;
    totalEnded = false;
    snap("init-total", assign("total"), ["badge:total"]);
    for (i = l as number; ; i++) {
      const h = i <= (rr as number);
      iS = h ? "loop" : "check-fail";
      if (h) pyI = i;
      snap("inner", [checkOp(`${i} <= ${rr}`, h)], h ? ["pointer:i"] : ["range:arr"]);
      if (!h) break;
      total += arr[i] as number;
      adds++;
      snap("add", assign("total"), [`arr[${i}]`, "badge:total"], { [i]: "compare" });
    }
    iS = "ended";
    answers.push(total);
    snap("push", assign("answers"), [`answers[${answers.length - 1}]`]);
  }
  snap("return", [ret([...answers])], ["array:answers"]);
  r.ret();
  return r.finish([...answers]);
}
