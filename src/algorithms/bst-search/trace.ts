import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { assign, checkOp, cmpOp, ret, vars } from "../kit";
import type { BstInput } from "../problems/trees";
import { BT } from "../tree";

export function traceBstSearch({ values, key: target }: BstInput): Trace {
  const r = new Recorder();
  const t = BT.bst(values);
  const root = t.root;
  let curr: string | null | undefined;
  const path: string[] = [];
  let comparisons = 0;
  const snap = (stepId: string, o: Op[], focus: string[], hl: Record<string, CellTone> = {}) =>
    r.step(stepId, {
      vars: vars({ root: [t.ref(root) ?? null, "tree"], target: [target, "int"], curr: [t.ref(curr), "tree"] }),
      ops: o,
      focus,
      viz: {
        structures: [t.struct({ pointers: { curr }, tones: { ...Object.fromEntries(path.map((id) => [id, "visited"])), ...hl } })],
        badges: [{ label: "target", value: target, tone: "accent" }],
        stats: [{ label: "Comparisons", value: comparisons }, { label: "Nodes", value: values.length }],
      },
    });
  r.call("search", { root: t.ref(root) ?? null, target });
  snap("enter", [{ type: "call", fn: "search" }], root ? [`node:${root}`] : []);
  curr = root;
  snap("init", assign("curr"), ["pointer:curr"]);
  for (;;) {
    const h = curr !== null;
    snap("loop", [checkOp("curr != null", h)], ["pointer:curr"]);
    if (!h || curr == null) break;
    path.push(curr);
    comparisons++;
    const eq = target === t.n(curr).val;
    snap("check-equal", [cmpOp(target, "==", t.n(curr).val, eq, "target", "curr.val")], [`node:${curr}`], { [curr]: "compare" });
    if (eq) {
      snap("return-true", [ret(true)], [`node:${curr}`], { [curr]: "found" });
      r.ret();
      return r.finish(true);
    }
    comparisons++;
    const less = target < t.n(curr).val;
    snap("check-less", [cmpOp(target, "<", t.n(curr).val, less, "target", "curr.val")], [`node:${curr}`], { [curr]: "compare" });
    if (less) {
      curr = t.n(curr).left;
      snap("go-left", assign("curr"), ["pointer:curr"]);
    } else {
      curr = t.n(curr).right;
      snap("go-right", assign("curr"), ["pointer:curr"]);
    }
  }
  snap("return-false", [ret(false)], []);
  r.ret();
  return r.finish(false);
}
