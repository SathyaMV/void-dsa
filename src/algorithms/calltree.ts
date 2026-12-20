import type { CellTone, Structure } from "../engine/types";

/** A recursion tree: one node per call, coloured by state. Also renders the live call stack. */
export class CallTree {
  readonly nodes = new Map<string, { label: string; children: string[]; sub?: string; state: "active" | "waiting" | "returned" | "memo" | "base" }>();
  readonly stack: string[] = [];
  root: string | null = null;
  private seq = 0;

  push(label: string): string {
    const id = `c${this.seq++}`;
    const parent = this.stack[this.stack.length - 1];
    this.nodes.set(id, { label, children: [], state: "active" });
    if (parent) {
      this.nodes.get(parent)!.children.push(id);
      this.nodes.get(parent)!.state = "waiting";
    } else this.root = id;
    this.stack.push(id);
    return id;
  }

  pop(result?: string, state: "returned" | "memo" | "base" = "returned") {
    const id = this.stack.pop()!;
    const n = this.nodes.get(id)!;
    if (result !== undefined) n.sub = `= ${result}`;
    n.state = state;
    const parent = this.stack[this.stack.length - 1];
    if (parent) this.nodes.get(parent)!.state = "active";
  }

  get current(): string | undefined {
    return this.stack[this.stack.length - 1];
  }

  structures(label = "recursion tree"): Structure[] {
    const tone: Record<string, CellTone> = { active: "active", waiting: "queued", returned: "visited", memo: "memo", base: "sorted" };
    return [
      {
        kind: "tree",
        id: "calls",
        label,
        layout: "nary",
        root: this.root,
        nodes: [...this.nodes.entries()].map(([id, n]) => ({ id, label: n.label, children: n.children, ...(n.sub ? { sub: n.sub } : {}) })),
        tones: Object.fromEntries([...this.nodes.entries()].map(([id, n]) => [id, tone[n.state] as CellTone])),
        pointers: [],
        emptyText: "no calls yet",
      },
      {
        kind: "stack",
        id: "callstack",
        label: "call stack",
        items: this.stack.map((id) => ({ id: `s-${id}`, value: this.nodes.get(id)!.label })),
        tones: this.stack.length ? { [`s-${this.stack[this.stack.length - 1]}`]: "active" } : {},
      },
    ];
  }
}
