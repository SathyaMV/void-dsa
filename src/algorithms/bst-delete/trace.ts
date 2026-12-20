import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace, VarEntry } from "../../engine/types";
import { assign, checkOp, cmpOp, ret, vars } from "../kit";
import type { BstInput } from "../problems/trees";
import { BT } from "../tree";

export function traceBstDelete({ values, key }: BstInput): Trace {
  const r = new Recorder();
  const t = BT.bst(values);
  let viewRoot: string | null = t.root;
  let comparisons = 0;
  const snap = (stepId: string, locals: Record<string, VarEntry>, o: Op[], focus: string[], view: { node?: string | null; succ?: string; hl?: Record<string, CellTone> } = {}) =>
    r.step(stepId, {
      vars: locals,
      ops: o,
      focus,
      viz: {
        structures: [t.struct({ root: viewRoot, pointers: { node: view.node, succ: view.succ }, tones: view.hl ?? {} })],
        badges: [{ label: "delete", value: key, tone: "accent" }],
        stats: [{ label: "Comparisons", value: comparisons }, { label: "Nodes", value: t.preorder(viewRoot).length }],
      },
    });

  const del = (node: string | null, k: number, top: boolean): string | null => {
    r.call("deleteNode", { node: t.ref(node) ?? null, key: k });
    let succ: string | undefined;
    const L = () => vars({ node: [t.ref(node) ?? null, "tree"], key: [k, "int"], succ: [t.ref(succ), "tree"] });
    const finish = (value: string | null, stepId: string, focus: string[], hl: Record<string, CellTone> = {}) => {
      if (top) viewRoot = value;
      snap(stepId, L(), [ret(t.ref(value) ?? null)], focus, { node, hl });
      r.ret();
      return value;
    };
    snap("enter", L(), [{ type: "call", fn: "deleteNode" }], node ? [`node:${node}`] : [], { node });
    snap("check-null", L(), [checkOp("node == null", node === null)], node ? [`node:${node}`] : [], { node });
    if (node === null) return finish(null, "return-null", []);
    const nv = t.n(node).val;
    comparisons++;
    const less = k < nv;
    snap("check-less", L(), [cmpOp(k, "<", nv, less, "key", "node.val")], [`node:${node}`], { node, hl: { [node]: "compare" } });
    if (less) {
      snap("go-left", L(), [{ type: "call", fn: "deleteNode" }], [`node:${node}`], { node });
      t.n(node).left = del(t.n(node).left, k, false);
      return finish(node, "return-node", [`node:${node}`]);
    }
    comparisons++;
    const greater = k > nv;
    snap("check-greater", L(), [cmpOp(k, ">", nv, greater, "key", "node.val")], [`node:${node}`], { node, hl: { [node]: "compare" } });
    if (greater) {
      snap("go-right", L(), [{ type: "call", fn: "deleteNode" }], [`node:${node}`], { node });
      t.n(node).right = del(t.n(node).right, k, false);
      return finish(node, "return-node", [`node:${node}`]);
    }
    // Found the node to delete.
    const noLeft = t.n(node).left === null;
    snap("no-left", L(), [checkOp("node.left == null", noLeft)], [`node:${node}`], { node, hl: { [node]: "removed" } });
    if (noLeft) return finish(t.n(node).right, "return-right", [`node:${node}`], { [node]: "removed" });
    const noRight = t.n(node).right === null;
    snap("no-right", L(), [checkOp("node.right == null", noRight)], [`node:${node}`], { node, hl: { [node]: "removed" } });
    if (noRight) return finish(t.n(node).left, "return-left", [`node:${node}`], { [node]: "removed" });
    succ = t.n(node).right as string;
    snap("find-succ", L(), assign("succ"), ["pointer:succ"], { node, succ, hl: { [node]: "removed", [succ]: "compare" } });
    for (;;) {
      const more = t.n(succ).left !== null;
      snap("succ-loop", L(), [checkOp("succ.left != null", more)], ["pointer:succ"], { node, succ, hl: { [node]: "removed", [succ]: "compare" } });
      if (!more) break;
      succ = t.n(succ).left as string;
      snap("succ-step", L(), assign("succ"), ["pointer:succ"], { node, succ, hl: { [node]: "removed", [succ]: "compare" } });
    }
    t.n(node).val = t.n(succ).val;
    snap("copy-succ", L(), assign("node.val"), [`node:${node}`, `node:${succ}`], { node, succ, hl: { [node]: "new", [succ]: "removed" } });
    snap("delete-succ", L(), [{ type: "call", fn: "deleteNode" }], [`node:${succ}`], { node, succ, hl: { [node]: "new" } });
    t.n(node).right = del(t.n(node).right, t.n(succ).val, false);
    return finish(node, "return-node", [`node:${node}`]);
  };

  const result = del(t.root, key, true);
  return r.finish(t.preorder(result));
}
