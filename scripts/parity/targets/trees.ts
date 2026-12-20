import { traceBstDelete } from "../../../src/algorithms/bst-delete/trace";
import { traceBstInorder } from "../../../src/algorithms/bst-inorder/trace";
import { traceBstInsert } from "../../../src/algorithms/bst-insert/trace";
import { traceBstSearch } from "../../../src/algorithms/bst-search/trace";
import { bstSchema, type BstInput } from "../../../src/algorithms/problems/trees";
import type { ParityTarget } from "../types";
import { makeCases } from "./util";

const cases = makeCases<BstInput>(bstSchema, [
  { values: [5], key: 5 },
  { values: [5], key: 1 },
  { values: [50, 30, 70, 20, 40, 60, 80], key: 50 },
  { values: [50, 30, 70, 20, 40, 60, 80], key: 30 },
  { values: [50, 30, 70, 20, 40, 60, 80], key: 20 },
  { values: [1, 2, 3, 4, 5], key: 3 },
  { values: [5, 3, 5, 3], key: 5 },
]);

const jsTree = `(function(m, vs) {
  let root = null;
  const ins = (n, v) => { if (!n) return new m.TreeNode(v); if (v < n.val) n.left = ins(n.left, v); else n.right = ins(n.right, v); return n; };
  for (const v of vs) root = ins(root, v);
  return root;
})`;
const jsBuild = new Function(`return ${jsTree}`)() as (m: any, vs: readonly number[]) => any;
const jsPre = (n: any): number[] => (n ? [n.val, ...jsPre(n.left), ...jsPre(n.right)] : []);
const pyPrelude = `
def build(vs):
    def ins(n, v):
        if n is None:
            return mod.TreeNode(v)
        if v < n.val:
            n.left = ins(n.left, v)
        else:
            n.right = ins(n.right, v)
        return n
    root = None
    for v in vs:
        root = ins(root, v)
    return root

def pre(n):
    return [] if n is None else [n.val] + pre(n.left) + pre(n.right)
`;
const javaHelpers = `
  static TreeNode ins(TreeNode n, int v) { if (n == null) return new TreeNode(v); if (v < n.val) n.left = ins(n.left, v); else n.right = ins(n.right, v); return n; }
  static TreeNode build(int[] vs) { TreeNode root = null; for (int v : vs) root = ins(root, v); return root; }
  static List<Integer> pre(TreeNode n) { List<Integer> o = new ArrayList<>(); if (n == null) return o; o.add(n.val); o.addAll(pre(n.left)); o.addAll(pre(n.right)); return o; }
`;
const V = `J.ints(J.get(in, "values"))`;
const K = `J.i(J.get(in, "key"))`;

export const treeTargets: ParityTarget<BstInput>[] = [
  {
    name: "BST · Insert", dir: "src/algorithms/bst-insert/code", files: { javascript: "buildTree.js", python: "build_tree.py", java: "BuildTree.java" }, cases, trace: traceBstInsert,
    js: { exports: ["TreeNode", "buildTree"], call: (m, i) => jsPre(m.buildTree(i.values)) }, py: { call: `pre(mod.build_tree(inp["values"]))`, prelude: pyPrelude }, java: { call: `pre(BuildTree.buildTree(${V}))`, helpers: javaHelpers },
  },
  {
    name: "BST · Search", dir: "src/algorithms/bst-search/code", files: { javascript: "search.js", python: "search.py", java: "BstSearch.java" }, cases, trace: traceBstSearch,
    js: { exports: ["TreeNode", "search"], call: (m, i) => m.search(jsBuild(m, i.values), i.key) }, py: { call: `mod.search(build(inp["values"]), inp["key"])`, prelude: pyPrelude }, java: { call: `BstSearch.search(build(${V}), ${K})`, helpers: javaHelpers },
  },
  {
    name: "BST · In-order", dir: "src/algorithms/bst-inorder/code", files: { javascript: "inorder.js", python: "inorder.py", java: "Inorder.java" }, cases, trace: traceBstInorder,
    js: { exports: ["TreeNode", "inorder"], call: (m, i) => m.inorder(jsBuild(m, i.values)) }, py: { call: `mod.inorder(build(inp["values"]))`, prelude: pyPrelude }, java: { call: `Inorder.inorder(build(${V}))`, helpers: javaHelpers },
  },
  {
    name: "BST · Delete", dir: "src/algorithms/bst-delete/code", files: { javascript: "deleteNode.js", python: "delete_node.py", java: "DeleteNode.java" }, cases, trace: traceBstDelete,
    js: { exports: ["TreeNode", "deleteNode"], call: (m, i) => jsPre(m.deleteNode(jsBuild(m, i.values), i.key)) }, py: { call: `pre(mod.delete_node(build(inp["values"]), inp["key"]))`, prelude: pyPrelude }, java: { call: `pre(DeleteNode.deleteNode(build(${V}), ${K}))`, helpers: javaHelpers },
  },
];
