import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { assign, checkOp, cmpOp, ret, vars } from "../kit";
import { LL } from "../linked";
import type { ListInput2 } from "../problems/linked";

export function traceListSearch({ values, value: target }: ListInput2): Trace {
  const r = new Recorder();
  const l = LL.from(values);
  const head = l.head;
  let curr: string | null | undefined, index: number | undefined;
  const visited: string[] = [];
  const snap = (stepId: string, ops: Op[], focus: string[], hl: Record<string, CellTone> = {}) => {
    const tones: Record<string, CellTone> = Object.fromEntries(visited.map((id) => [id, "visited"]));
    r.step(stepId, {
      vars: vars({ head: [l.ref(head) ?? null, "node"], target: [target, "int"], curr: [l.ref(curr), "node"], index: [index, "int"] }),
      ops,
      focus,
      viz: { structures: [l.struct({ pointers: { head, curr }, tones: { ...tones, ...hl } })], badges: [{ label: "target", value: target, tone: "accent" }], stats: [{ label: "Nodes visited", value: visited.length }, { label: "Length", value: values.length }] },
    });
  };
  r.call("search", { head: l.ref(head) ?? null, target });
  snap("enter", [{ type: "call", fn: "search" }], ["pointer:head"]);
  curr = head;
  snap("init-curr", assign("curr"), ["pointer:curr"]);
  index = 0;
  snap("init-index", assign("index"), ["pointer:curr"]);
  for (;;) {
    const h = curr !== null;
    snap("loop", [checkOp("curr != null", h)], ["pointer:curr"]);
    if (!h || curr == null) break;
    visited.push(curr);
    const hit = l.val(curr) === target;
    snap("check", [cmpOp(l.val(curr), "==", target, hit, "curr.val", "target")], [`node:${curr}`, "badge:target"], { [curr]: "compare" });
    if (hit) {
      snap("return-found", [ret(index)], [`node:${curr}`], { [curr]: "found" });
      r.ret();
      return r.finish(index);
    }
    curr = l.next(curr);
    snap("advance", assign("curr"), ["pointer:curr"]);
    index++;
    snap("inc-index", assign("index"), ["pointer:curr"]);
  }
  snap("return-not-found", [ret(-1)], ["badge:target"]);
  r.ret();
  return r.finish(-1);
}
