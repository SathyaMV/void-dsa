import { Recorder } from "../../engine/recorder";
import type { Badge, CellTone, Op, Trace, VarEntry } from "../../engine/types";
import { assign, checkOp, cmpOp, ret, vars } from "../kit";
import type { BstInput } from "../problems/trees";
import { BT } from "../tree";

export function traceBstInsert({ values }: BstInput): Trace {
  const r = new Recorder();
  const t = new BT();
  let root: string | null | undefined;
  let comparisons = 0;
  const snap = (stepId: string, locals: Record<string, VarEntry>, o: Op[], focus: string[], view: { node?: string | null; path?: string[]; hl?: Record<string, CellTone>; badge?: Badge } = {}) => {
    const tones: Record<string, CellTone> = Object.fromEntries((view.path ?? []).map((id) => [id, "visited"]));
    r.step(stepId, {
      vars: locals,
      ops: o,
      focus,
      viz: {
        structures: [t.struct({ root: root ?? null, pointers: { root: root ?? undefined, node: view.node }, tones: { ...tones, ...(view.hl ?? {}) } })],
        badges: view.badge ? [view.badge] : [],
        stats: [{ label: "Comparisons", value: comparisons }, { label: "Nodes", value: t.preorder(root ?? null).length }],
      },
    });
  };
  let xIdx = -1, x: number | undefined, xEnded = false;
  const B = () => vars({ values: [[...values], "int[]"], root: [t.ref(root), "tree"], x: [x, "int", { ended: xEnded }] });

  const insert = (node: string | null, val: number, path: string[]): string => {
    r.call("insert", { node: t.ref(node) ?? null, val });
    const L = () => vars({ node: [t.ref(node) ?? null, "tree"], val: [val, "int"] });
    snap("enter", L(), [{ type: "call", fn: "insert" }], node ? [`node:${node}`] : [], { node, path });
    const isNull = node === null;
    snap("check-null", L(), [checkOp("node == null", isNull)], node ? [`node:${node}`] : [], { node, path });
    if (node === null) {
      const id = t.create(val);
      snap("create", L(), [ret(`TreeNode(${val})`)], [], { node, path, badge: { label: "new node", value: val, tone: "success" } });
      r.ret();
      return id;
    }
    comparisons++;
    const less = val < t.n(node).val;
    snap("check-less", L(), [cmpOp(val, "<", t.n(node).val, less, "val", "node.val")], [`node:${node}`], { node, path, hl: { [node]: "compare" } });
    if (less) {
      snap("go-left", L(), [{ type: "call", fn: "insert" }], [`node:${node}`], { node, path });
      const child = insert(t.n(node).left, val, [...path, node]);
      t.n(node).left = child;
    } else {
      snap("go-right", L(), [{ type: "call", fn: "insert" }], [`node:${node}`], { node, path });
      const child = insert(t.n(node).right, val, [...path, node]);
      t.n(node).right = child;
    }
    const kids = [t.n(node).left, t.n(node).right].filter((c): c is string => c !== null);
    const fresh = kids.find((k) => t.n(k).val === val && t.n(k).left === null && t.n(k).right === null);
    snap("return-node", L(), [ret(t.ref(node) ?? null)], [`node:${node}`], { node, path, ...(fresh ? { hl: { [fresh]: "new" } } : {}) });
    r.ret();
    return node;
  };

  r.call("buildTree", { values: [...values] });
  snap("build", B(), [{ type: "call", fn: "buildTree" }], []);
  root = null;
  snap("init-root", B(), assign("root"), []);
  for (;;) {
    xIdx++;
    const has = xIdx < values.length;
    if (has) {
      x = values[xIdx] as number;
      xEnded = false;
    } else xEnded = x !== undefined;
    snap("loop", B(), [checkOp("more values", has)], [], has && root ? {} : {});
    if (!has) break;
    snap("insert-call", B(), [{ type: "call", fn: "insert" }], root ? [`node:${root}`] : [], { badge: { label: "inserting", value: x as number, tone: "accent" } });
    root = insert(root, x as number, []);
  }
  snap("return-root", B(), [ret(t.ref(root) ?? null)], root ? [`node:${root}`] : []);
  r.ret();
  return r.finish(t.preorder(root));
}
