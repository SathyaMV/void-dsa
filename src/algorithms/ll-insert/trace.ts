import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { assign, checkOp, cmpOp, type LoopState, loopVarS, ret, vars } from "../kit";
import { LL } from "../linked";
import type { ListInput2 } from "../problems/linked";

export function traceListInsert({ values, value, index }: ListInput2): Trace {
  const r = new Recorder();
  const l = LL.from(values);
  const head = l.head;
  let node: string | undefined, prev: string | null | undefined;
  let i: number | undefined, pyI: number | undefined, iS: LoopState = "none";
  let hops = 0;
  const snap = (stepId: string, ops: Op[], focus: string[], o: { hl?: Record<string, CellTone>; edge?: Record<string, CellTone>; newHead?: string } = {}) => {
    const tones: Record<string, CellTone> = node ? { [node]: "new" } : {};
    const realHead = l.head;
    if (o.newHead) l.head = o.newHead;
    const s = l.struct({ pointers: { head, node, prev }, tones: { ...tones, ...(o.hl ?? {}) }, ...(o.edge ? { edgeTones: o.edge } : {}) });
    l.head = realHead;
    r.step(stepId, {
      vars: vars({ head: [l.ref(head) ?? null, "node"], index: [index, "int"], value: [value, "int"], node: [l.ref(node), "node"], prev: [l.ref(prev), "node"], i: loopVarS(i, pyI, iS) }),
      ops,
      focus,
      viz: { structures: [s], badges: [{ label: "insert at", value: index, tone: "accent" }], stats: [{ label: "Hops", value: hops }, { label: "Length", value: l.walk(o.newHead ?? head).length }] },
    });
  };
  r.call("insertAt", { head: l.ref(head) ?? null, index, value });
  snap("enter", [{ type: "call", fn: "insertAt" }], ["pointer:head"]);
  node = l.create(value);
  snap("create", assign("node"), [`node:${node}`]);
  const atHead = index === 0;
  snap("check-head", [cmpOp(index, "==", 0, atHead, "index")], ["badge:insert at"]);
  if (atHead) {
    l.setNext(node, head);
    snap("link-head", assign("node.next"), [`edge:${node}`], { edge: { [node]: "new" } });
    snap("return-new-head", [ret(l.values(node))], [`node:${node}`], { newHead: node });
    r.ret();
    return r.finish(l.values(node));
  }
  prev = head;
  snap("init-prev", assign("prev"), ["pointer:prev"]);
  for (i = 0; ; i++) {
    const h = i < index - 1;
    iS = h ? "loop" : "check-fail";
    if (h) pyI = i;
    snap("walk-loop", [checkOp(`${i} < ${index - 1}`, h)], ["pointer:prev"]);
    if (!h) break;
    prev = l.next(prev as string);
    hops++;
    snap("walk", assign("prev"), ["pointer:prev"]);
  }
  iS = "ended";
  l.setNext(node, l.next(prev as string));
  snap("link-next", assign("node.next"), [`edge:${node}`], { edge: { [node]: "new" } });
  l.setNext(prev as string, node);
  snap("link-prev", assign("prev.next"), [`edge:${prev}`], { edge: { [prev as string]: "new", [node]: "new" } });
  snap("return-head", [ret(l.values(head))], ["pointer:head"]);
  r.ret();
  return r.finish(l.values(head));
}
