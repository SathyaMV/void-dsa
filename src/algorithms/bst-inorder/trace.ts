import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace, VarEntry } from "../../engine/types";
import { arrayStruct, assign, checkOp, ret, vars } from "../kit";
import type { BstInput } from "../problems/trees";
import { BT } from "../tree";

export function traceBstInorder({ values }: BstInput): Trace {
  const r = new Recorder();
  const t = BT.bst(values);
  const root = t.root;
  let out: number[] | undefined;
  const done = new Set<string>();
  const onStack: string[] = [];
  let calls = 0;
  const snap = (stepId: string, locals: Record<string, VarEntry>, o: Op[], focus: string[], node?: string | null, hl: Record<string, CellTone> = {}) => {
    const tones: Record<string, CellTone> = {};
    for (const id of onStack) tones[id] = "queued";
    for (const id of done) tones[id] = "visited";
    r.step(stepId, {
      vars: locals,
      ops: o,
      focus,
      viz: {
        structures: [t.struct({ pointers: { node }, tones: { ...tones, ...hl } }), arrayStruct({ id: "out", label: "out (visit order)", values: out ? [...out] : [], emptyText: out ? "empty" : "not created yet" })],
        badges: [],
        stats: [{ label: "Calls", value: calls }, { label: "Visited", value: done.size }],
      },
    });
  };
  const visit = (node: string | null) => {
    r.call("visit", { node: t.ref(node) ?? null });
    calls++;
    if (node) onStack.push(node);
    const L = () => vars({ node: [t.ref(node) ?? null, "tree"], out: [out ? [...out] : undefined, "list<int>"] });
    snap("enter", L(), [{ type: "call", fn: "visit" }], node ? [`node:${node}`] : [], node);
    snap("check-null", L(), [checkOp("node == null", node === null)], node ? [`node:${node}`] : [], node);
    if (node === null) {
      snap("return-null", L(), [ret(null)], [], node);
      r.ret();
      return;
    }
    snap("go-left", L(), [{ type: "call", fn: "visit" }], [`node:${node}`], node);
    visit(t.n(node).left);
    out!.push(t.n(node).val);
    done.add(node);
    snap("record", L(), assign("out"), [`node:${node}`, `out[${out!.length - 1}]`], node, { [node]: "found" });
    snap("go-right", L(), [{ type: "call", fn: "visit" }], [`node:${node}`], node);
    visit(t.n(node).right);
    onStack.pop();
    r.ret();
  };
  r.call("inorder", { root: t.ref(root) ?? null });
  const D = () => vars({ root: [t.ref(root) ?? null, "tree"], out: [out ? [...out] : undefined, "list<int>"] });
  snap("start", D(), [{ type: "call", fn: "inorder" }], []);
  out = [];
  snap("init-out", D(), assign("out"), ["array:out"]);
  snap("call", D(), [{ type: "call", fn: "visit" }], root ? [`node:${root}`] : []);
  visit(root);
  snap("return", D(), [ret([...out])], ["array:out"]);
  r.ret();
  return r.finish([...out]);
}
