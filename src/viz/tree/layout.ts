import type { TreeStructure } from "../../engine/types";

export interface Placed {
  readonly x: number;
  readonly depth: number;
}

/**
 * Binary trees: x = in-order position, so a BST reads left-to-right in sorted order.
 * N-ary trees: leaves take consecutive slots, parents sit above the middle of their children.
 */
export function layoutTree(s: Pick<TreeStructure, "nodes" | "root" | "layout">): { pos: Map<string, Placed>; width: number; depth: number } {
  const byId = new Map(s.nodes.map((n) => [n.id, n]));
  const pos = new Map<string, Placed>();
  let counter = 0;
  let maxDepth = 0;
  const seen = new Set<string>();

  const binary = (id: string | null, depth: number) => {
    if (id === null || seen.has(id)) return;
    const n = byId.get(id);
    if (!n) return;
    seen.add(id);
    maxDepth = Math.max(maxDepth, depth);
    binary(n.children[0] ?? null, depth + 1);
    pos.set(id, { x: counter++, depth });
    binary(n.children[1] ?? null, depth + 1);
  };

  const nary = (id: string, depth: number): number => {
    if (seen.has(id)) return pos.get(id)?.x ?? 0;
    seen.add(id);
    maxDepth = Math.max(maxDepth, depth);
    const kids = (byId.get(id)?.children ?? []).filter((c): c is string => c !== null && byId.has(c));
    let x: number;
    if (kids.length === 0) x = counter++;
    else {
      const xs = kids.map((k) => nary(k, depth + 1));
      x = (Math.min(...xs) + Math.max(...xs)) / 2;
    }
    pos.set(id, { x, depth });
    return x;
  };

  if (s.root !== null) {
    if (s.layout === "binary") binary(s.root, 0);
    else nary(s.root, 0);
  }
  return { pos, width: Math.max(counter, 1), depth: maxDepth };
}
