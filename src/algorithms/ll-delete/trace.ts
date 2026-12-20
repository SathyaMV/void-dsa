import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { assign, checkOp, cmpOp, ret, vars } from "../kit";
import { LL } from "../linked";
import type { ListInput2 } from "../problems/linked";

export function traceListDelete({ values, value: target }: ListInput2): Trace {
  const r = new Recorder();
  const l = LL.from(values);
  const head = l.head as string;
  const order = l.walk(head);
  let prev: string | undefined, removed: string | undefined;
  let hops = 0;
  const snap = (stepId: string, ops: Op[], focus: string[], o: { hl?: Record<string, CellTone>; edge?: Record<string, CellTone>; viewHead?: string | null } = {}) => {
    const tones: Record<string, CellTone> = removed ? { [removed]: "removed" } : {};
    r.step(stepId, {
      vars: vars({ head: [l.ref(head) ?? null, "node"], target: [target, "int"], prev: [l.ref(prev), "node"] }),
      ops,
      focus,
      viz: {
        structures: [l.struct({ order, pointers: { head: o.viewHead === undefined ? head : o.viewHead, prev }, tones: { ...tones, ...(o.hl ?? {}) }, ...(o.edge ? { edgeTones: o.edge } : {}) })],
        badges: [{ label: "delete", value: target, tone: "accent" }],
        stats: [{ label: "Hops", value: hops }, { label: "Length", value: l.walk(o.viewHead === undefined ? head : o.viewHead).length }],
      },
    });
  };
  r.call("deleteValue", { head: l.ref(head) ?? null, target });
  snap("enter", [{ type: "call", fn: "deleteValue" }], ["pointer:head"]);
  const headHit = l.val(head) === target;
  snap("check-head", [cmpOp(l.val(head), "==", target, headHit, "head.val", "target")], [`node:${head}`], { hl: { [head]: "compare" } });
  if (headHit) {
    removed = head;
    const nh = l.next(head);
    snap("return-next", [ret(l.values(nh))], [`node:${head}`], { viewHead: nh });
    r.ret();
    return r.finish(l.values(nh));
  }
  prev = head;
  snap("init-prev", assign("prev"), ["pointer:prev"]);
  for (;;) {
    const nx = l.next(prev);
    const h = nx !== null;
    snap("loop", [checkOp("prev.next != null", h)], ["pointer:prev", `edge:${prev}`]);
    if (!h || nx === null) break;
    const hit = l.val(nx) === target;
    snap("check", [cmpOp(l.val(nx), "==", target, hit, "prev.next.val", "target")], [`node:${nx}`], { hl: { [nx]: "compare" } });
    if (hit) {
      removed = nx;
      l.setNext(prev, l.next(nx));
      snap("unlink", assign("prev.next"), [`edge:${prev}`, `node:${nx}`], { edge: { [prev]: "new" } });
      snap("return-head", [ret(l.values(head))], ["pointer:head"]);
      r.ret();
      return r.finish(l.values(head));
    }
    prev = nx;
    hops++;
    snap("advance", assign("prev"), ["pointer:prev"]);
  }
  snap("return-unchanged", [ret(l.values(head))], ["pointer:head"]);
  r.ret();
  return r.finish(l.values(head));
}
