import type { CellTone, LinkedListStructure, NodePointer } from "../engine/types";

/** Mutable linked list state used by traces; ids are stable so the visualizer can animate. */
export class LL {
  readonly nodes = new Map<string, { value: number; next: string | null }>();
  head: string | null = null;
  private seq = 0;

  static from(values: readonly number[]): LL {
    const l = new LL();
    let prev: string | null = null;
    for (const v of values) {
      const id = l.create(v);
      if (prev === null) l.head = id;
      else l.nodes.get(prev)!.next = id;
      prev = id;
    }
    return l;
  }

  create(value: number): string {
    const id = `n${this.seq++}`;
    this.nodes.set(id, { value, next: null });
    return id;
  }

  val(id: string): number {
    return this.nodes.get(id)!.value;
  }

  next(id: string): string | null {
    return this.nodes.get(id)!.next;
  }

  setNext(id: string, next: string | null) {
    this.nodes.get(id)!.next = next;
  }

  /** Ids reachable from a node, in order (cycle-safe). */
  walk(from: string | null): string[] {
    const out: string[] = [];
    const seen = new Set<string>();
    for (let c = from; c !== null && !seen.has(c); c = this.next(c)) {
      seen.add(c);
      out.push(c);
    }
    return out;
  }

  values(from: string | null = this.head): number[] {
    return this.walk(from).map((id) => this.val(id));
  }

  /** Display label for a node reference held in a variable. */
  ref(id: string | null | undefined): string | null | undefined {
    if (id === undefined) return undefined;
    return id === null ? null : `ListNode(${this.val(id)})`;
  }

  struct(o: { label?: string; order?: readonly string[]; pointers?: Record<string, string | null | undefined>; tones?: Record<string, CellTone>; edgeTones?: Record<string, CellTone> } = {}): LinkedListStructure {
    const reach = this.walk(this.head);
    const order = o.order ? [...o.order] : [...reach, ...[...this.nodes.keys()].filter((k) => !reach.includes(k))];
    const pointers: NodePointer[] = Object.entries(o.pointers ?? {})
      .filter((e): e is [string, string | null] => e[1] !== undefined)
      .map(([name, target]) => ({ name, target }));
    return {
      kind: "linkedList",
      id: "list",
      label: o.label ?? "linked list",
      nodes: [...this.nodes.entries()].filter(([id]) => order.includes(id)).map(([id, n]) => ({ id, value: n.value, next: n.next })),
      order,
      pointers,
      tones: o.tones ?? {},
      ...(o.edgeTones ? { edgeTones: o.edgeTones } : {}),
    };
  }
}

/** Shared parity helpers: build/flatten lists in each language. */
export const LIST_NODE = { js: "ListNode" };
