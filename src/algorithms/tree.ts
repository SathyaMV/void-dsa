import type { CellTone, TreeStructure } from "../engine/types";

/** Mutable binary tree state used by traces. Node ids are stable so the visualizer can animate. */
export class BT {
  readonly nodes = new Map<string, { val: number; left: string | null; right: string | null }>();
  root: string | null = null;
  private seq = 0;

  create(val: number): string {
    const id = `t${this.seq++}`;
    this.nodes.set(id, { val, left: null, right: null });
    return id;
  }

  /** Plain BST insert (duplicates go right), used to prepare input trees. */
  static bst(values: readonly number[]): BT {
    const t = new BT();
    for (const v of values) {
      const id = t.create(v);
      if (t.root === null) {
        t.root = id;
        continue;
      }
      let c = t.root;
      for (;;) {
        const n = t.n(c);
        const side = v < n.val ? "left" : "right";
        const next = n[side];
        if (next === null) {
          n[side] = id;
          break;
        }
        c = next;
      }
    }
    return t;
  }

  n(id: string) {
    return this.nodes.get(id)!;
  }

  ref(id: string | null | undefined): string | null | undefined {
    if (id === undefined) return undefined;
    return id === null ? null : `TreeNode(${this.n(id).val})`;
  }

  preorder(id: string | null = this.root): number[] {
    if (id === null) return [];
    const n = this.n(id);
    return [n.val, ...this.preorder(n.left), ...this.preorder(n.right)];
  }

  struct(o: { label?: string; pointers?: Record<string, string | null | undefined>; tones?: Record<string, CellTone>; root?: string | null; sub?: Record<string, string> } = {}): TreeStructure {
    const root = o.root === undefined ? this.root : o.root;
    const reach = new Set<string>();
    const walk = (id: string | null) => {
      if (id === null || reach.has(id)) return;
      reach.add(id);
      walk(this.n(id).left);
      walk(this.n(id).right);
    };
    walk(root);
    return {
      kind: "tree",
      id: "tree",
      label: o.label ?? "tree",
      layout: "binary",
      root,
      nodes: [...this.nodes.entries()]
        .filter(([id]) => reach.has(id))
        .map(([id, n]) => ({ id, label: String(n.val), children: [n.left, n.right], ...(o.sub?.[id] ? { sub: o.sub[id] } : {}) })),
      tones: o.tones ?? {},
      pointers: Object.entries(o.pointers ?? {})
        .filter((e): e is [string, string | null] => e[1] !== undefined)
        .map(([name, target]) => ({ name, target })),
      emptyText: "empty tree (root is null)",
    };
  }
}
