import { parseSource } from "../../engine/source";
import { finalStat, forEachText, num, result, val } from "../kit";
import type { Approach, StepDef } from "../types";
import type { BstInput } from "../problems/trees";
import { traceBstInsert } from "./trace";
import javascript from "./code/buildTree.js?raw";
import java from "./code/BuildTree.java?raw";
import python from "./code/build_tree.py?raw";

type Ev = Parameters<StepDef<BstInput>["explain"]>[0];
const nodeVal = (e: Ev) => String(val(e, "node")).replace(/\D+/g, "");

const steps: Record<string, StepDef<BstInput>> = {
  build: { label: "Build a BST", why: "A binary search tree keeps every left subtree smaller and every right subtree larger (or equal), so searching can skip half of what's left at each node.", explain: (e) => `Insert ${(e.vars.values?.value as number[]).length} values one by one.` },
  "init-root": { label: "Start with an empty tree", why: "An empty tree is represented by root = null.", explain: () => "root = null." },
  loop: { label: "Next value", why: "Insert values in the given order. The order decides the tree's shape.", explain: (e) => forEachText({ v: "x", value: e.vars.x?.value, holds: result(e), source: "values" }) },
  "insert-call": { label: "Insert it", why: "insert returns the (possibly new) root of the tree it was given.", explain: (e) => `root = insert(root, ${num(e, "x")}).` },
  enter: { label: "Visit a node", why: "Each recursive call looks at one node on the way down.", explain: (e) => (e.vars.node?.value === null ? `node is null: this is where ${num(e, "val")} belongs.` : `At node ${nodeVal(e)}, inserting ${num(e, "val")}.`) },
  "check-null": { label: "Empty spot?", why: "Reaching null means we've found the empty position for the new value.", explain: (e) => (result(e) ? "Yes, node is null." : "No, keep going down.") },
  create: { label: "Create the node", why: "The new node is returned to the parent call, which links it in when the call returns.", explain: (e) => `Return a new TreeNode(${num(e, "val")}).` },
  "check-less": { label: "Go left or right?", why: "Smaller values go left, others go right. That's what keeps the tree searchable.", explain: (e) => `${num(e, "val")} ${result(e) ? "<" : "≥"} ${nodeVal(e)}, so go ${result(e) ? "left" : "right"}.` },
  "go-left": { label: "Insert into the left subtree", why: "The recursive call returns the left subtree with the value inserted; we store it back in node.left.", explain: (e) => `node.left = insert(node.left, ${num(e, "val")}).` },
  "go-right": { label: "Insert into the right subtree", why: "Same on the right side.", explain: (e) => `node.right = insert(node.right, ${num(e, "val")}).` },
  "return-node": { label: "Return this node", why: "This node is still the root of its subtree; returning it keeps the parent's link unchanged.", explain: (e) => `Back at ${nodeVal(e)}: return it to the caller.` },
  "return-root": { label: "Return the root", why: "The finished tree.", explain: (e) => `Return ${String(val(e, "root"))}.` },
};

export const bstInsert: Approach<BstInput> = {
  id: "insert",
  label: "Insert (build tree)",
  summary: "Insert each value by walking down from the root: smaller goes left, larger goes right, until an empty spot.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(log n) per insert", average: "O(log n) per insert", worst: "O(n) per insert", space: "O(h) recursion", why: "Each insert walks one root-to-leaf path, which is about log₂ n long in a balanced tree. Inserting already-sorted values makes a chain (every node has only a right child), so the path is n long. The recursion uses one stack frame per level." },
  metric: finalStat("Comparisons"),
  run: traceBstInsert,
};
