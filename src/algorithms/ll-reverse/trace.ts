import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { assign, checkOp, ret, vars } from "../kit";
import { LL } from "../linked";
import type { ListInput2 } from "../problems/linked";

export function traceListReverse({ values }: ListInput2): Trace {
  const r = new Recorder();
  const l = LL.from(values);
  const head = l.head;
  const order = l.walk(head);
  let prev: string | null | undefined, curr: string | null | undefined, nxt: string | null | undefined, nxtEnded = false;
  let flips = 0;
  const flipped = new Set<string>();
  const snap = (stepId: string, ops: Op[], focus: string[], o: { hl?: Record<string, CellTone>; edge?: Record<string, CellTone> } = {}) => {
    const tones: Record<string, CellTone> = Object.fromEntries([...flipped].map((id) => [id, "sorted"]));
    const edge: Record<string, CellTone> = Object.fromEntries([...flipped].map((id) => [id, "sorted"]));
    r.step(stepId, {
      vars: vars({ head: [l.ref(head) ?? null, "node"], prev: [l.ref(prev), "node"], curr: [l.ref(curr), "node"], nxt: [l.ref(nxt), "node", { ended: nxtEnded }] }),
      ops,
      focus,
      viz: {
        structures: [l.struct({ order, pointers: { head, prev, curr, ...(nxtEnded ? {} : { nxt }) }, tones: { ...tones, ...(o.hl ?? {}) }, edgeTones: { ...edge, ...(o.edge ?? {}) } })],
        badges: [],
        stats: [{ label: "Links flipped", value: flips }, { label: "Length", value: values.length }],
      },
    });
  };
  r.call("reverse", { head: l.ref(head) ?? null });
  snap("enter", [{ type: "call", fn: "reverse" }], ["pointer:head"]);
  prev = null;
  snap("init-prev", assign("prev"), ["pointer:prev"]);
  curr = head;
  snap("init-curr", assign("curr"), ["pointer:curr"]);
  for (;;) {
    const h = curr !== null;
    if (nxt !== undefined) nxtEnded = true;
    snap("loop", [checkOp("curr != null", h)], ["pointer:curr"]);
    if (!h || curr == null) break;
    nxt = l.next(curr);
    nxtEnded = false;
    snap("save-next", assign("nxt"), ["pointer:nxt"]);
    l.setNext(curr, prev);
    flipped.add(curr);
    flips++;
    snap("flip", assign("curr.next"), [`edge:${curr}`], { edge: { [curr]: "new" }, hl: { [curr]: "active" } });
    prev = curr;
    snap("move-prev", assign("prev"), ["pointer:prev"]);
    curr = nxt;
    snap("move-curr", assign("curr"), ["pointer:curr"]);
  }
  snap("return", [ret(l.values(prev))], ["pointer:prev"]);
  r.ret();
  return r.finish(l.values(prev));
}
