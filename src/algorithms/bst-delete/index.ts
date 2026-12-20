import { parseSource } from "../../engine/source";
import { finalStat, num, result, val } from "../kit";
import type { Approach, StepDef } from "../types";
import type { BstInput } from "../problems/trees";
import { traceBstDelete } from "./trace";
import javascript from "./code/deleteNode.js?raw";
import java from "./code/DeleteNode.java?raw";
import python from "./code/delete_node.py?raw";

type Ev = Parameters<StepDef<BstInput>["explain"]>[0];
const nv = (e: Ev, name = "node") => String(val(e, name)).replace(/\D+/g, "");

const steps: Record<string, StepDef<BstInput>> = {
  enter: { label: "Delete from a subtree", why: "deleteNode returns the new root of the subtree it was given, so the parent can re-link it.", explain: (e) => (e.vars.node?.value === null ? "This subtree is empty." : `Delete ${num(e, "key")} from the subtree rooted at ${nv(e)}.`) },
  "check-null": { label: "Empty subtree?", why: "If we reach null, the key isn't in the tree.", explain: (e) => (result(e) ? "Yes: the key isn't here." : "No.") },
  "return-null": { label: "Nothing to delete", why: "An empty subtree stays empty.", explain: () => "Return null." },
  "check-less": { label: "Key on the left?", why: "BST order tells us where the key must be.", explain: (e) => `${num(e, "key")} ${result(e) ? "<" : "≥"} ${nv(e)}.` },
  "go-left": { label: "Delete in the left subtree", why: "The left subtree may change shape, so store whatever root it returns.", explain: (e) => `node.left = deleteNode(node.left, ${num(e, "key")}).` },
  "check-greater": { label: "Key on the right?", why: "If not smaller and not larger, this is the node.", explain: (e) => (result(e) ? `${num(e, "key")} > ${nv(e)}.` : `${num(e, "key")} == ${nv(e)}: this is the node to delete.`) },
  "go-right": { label: "Delete in the right subtree", why: "Same on the right side.", explain: (e) => `node.right = deleteNode(node.right, ${num(e, "key")}).` },
  "no-left": { label: "Missing a left child?", why: "With no left child, the right subtree can simply take this node's place (this also covers leaves).", explain: (e) => (result(e) ? "Yes: replace the node with its right subtree." : "No, it has a left child.") },
  "return-right": { label: "Replace with the right child", why: "Returning node.right makes the parent link skip this node.", explain: () => "Return node.right." },
  "no-right": { label: "Missing a right child?", why: "Then the left subtree takes its place.", explain: (e) => (result(e) ? "Yes: replace the node with its left subtree." : "No: it has two children.") },
  "return-left": { label: "Replace with the left child", why: "Returning node.left splices this node out.", explain: () => "Return node.left." },
  "find-succ": { label: "Find the in-order successor", why: "With two children, replace the value with the next larger value: the smallest node in the right subtree. That keeps BST order.", explain: (e) => `succ = ${nv(e)}'s right child, ${nv(e, "succ")}.` },
  "succ-loop": { label: "Can we go further left?", why: "The smallest value in a subtree is its leftmost node.", explain: (e) => (result(e) ? `${nv(e, "succ")} has a left child, so keep going.` : `${nv(e, "succ")} is the leftmost node: it's the successor.`) },
  "succ-step": { label: "Go left", why: "Keep looking for the leftmost node.", explain: (e) => `succ = ${nv(e, "succ")}.` },
  "copy-succ": { label: "Copy the successor's value", why: "The node stays in place; it just takes the successor's value.", explain: (e) => `node.val = ${nv(e, "succ")}.` },
  "delete-succ": { label: "Remove the successor", why: "Its value now lives here, so delete the original from the right subtree. It has no left child, so that deletion is easy.", explain: (e) => `node.right = deleteNode(node.right, ${nv(e, "succ")}).` },
  "return-node": { label: "Return this node", why: "This subtree's root didn't change.", explain: (e) => `Return ${nv(e)}.` },
};

export const bstDelete: Approach<BstInput> = {
  id: "delete",
  label: "Delete",
  summary: "Find the key; splice out nodes with at most one child, or replace a two-child node with its in-order successor.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(log n)", average: "O(log n)", worst: "O(n)", space: "O(h)", why: "Finding the node and its successor each walk at most one root-to-leaf path: log n when balanced, n in a chain. The recursion uses one frame per level." },
  metric: finalStat("Comparisons"),
  run: traceBstDelete,
};
