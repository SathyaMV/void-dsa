import { parseSource } from "../../engine/source";
import { arr, finalStat, list, result, val } from "../kit";
import type { Approach, StepDef } from "../types";
import type { BstInput } from "../problems/trees";
import { traceBstInorder } from "./trace";
import javascript from "./code/inorder.js?raw";
import java from "./code/Inorder.java?raw";
import python from "./code/inorder.py?raw";

type Ev = Parameters<StepDef<BstInput>["explain"]>[0];
const nv = (e: Ev) => String(val(e, "node")).replace(/\D+/g, "");

const steps: Record<string, StepDef<BstInput>> = {
  start: { label: "In-order traversal", why: "In-order visits left subtree, then the node, then the right subtree. On a BST this lists the values in sorted order.", explain: () => "Traverse the whole tree." },
  "init-out": { label: "Empty result", why: "Visited values are appended here.", explain: () => "out = []." },
  call: { label: "Visit the root", why: "The recursive helper does the work.", explain: () => "Call visit(root, out)." },
  enter: { label: "Visit a subtree", why: "Each call handles one subtree. The call stack (inspector) shows the chain of nodes waiting for their left subtree to finish.", explain: (e) => (e.vars.node?.value === null ? "node is null (an empty subtree)." : `Visit the subtree rooted at ${nv(e)}.`) },
  "check-null": { label: "Empty subtree?", why: "The base case: an empty subtree has nothing to visit.", explain: (e) => (result(e) ? "Yes, nothing here." : "No.") },
  "return-null": { label: "Return", why: "Go back up to the caller.", explain: () => "Return to the parent call." },
  "go-left": { label: "Left subtree first", why: "Everything smaller than this node lives on the left, so it must be listed first.", explain: (e) => `Visit ${nv(e)}'s left subtree before ${nv(e)} itself.` },
  record: { label: "Visit this node", why: "The left side is finished, so this node is the next smallest value.", explain: (e) => `Append ${nv(e)}: out = ${list(arr(e, "out"))}.` },
  "go-right": { label: "Then the right subtree", why: "Larger values come after this node.", explain: (e) => `Visit ${nv(e)}'s right subtree.` },
  return: { label: "Return the values", why: "In sorted order, because the tree is a BST.", explain: (e) => `Return ${list(arr(e, "out"))}.` },
};

export const bstInorder: Approach<BstInput> = {
  id: "inorder",
  label: "In-order Traversal",
  summary: "Recursively visit left subtree, node, right subtree; on a BST this yields sorted order.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(n)", average: "O(n)", worst: "O(n)", space: "O(h)", why: "Every node is visited once, plus one call for each empty child. The call stack is as deep as the tree's height h: log n when balanced, n when it's a chain." },
  metric: finalStat("Calls"),
  run: traceBstInorder,
};
