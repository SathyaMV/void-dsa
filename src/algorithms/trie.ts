import type { CellTone, TreeStructure } from "../engine/types";

/** Trie state keyed by prefix: the node for "ca" has id "p:ca". */
export class Trie {
  readonly nodes = new Map<string, { children: Map<string, string>; isEnd: boolean }>();
  constructor() {
    this.nodes.set("p:", { children: new Map(), isEnd: false });
  }
  static of(words: readonly string[]): Trie {
    const t = new Trie();
    for (const w of words) {
      let id = "p:";
      for (const ch of w) id = t.child(id, ch) ?? t.add(id, ch);
      t.nodes.get(id)!.isEnd = true;
    }
    return t;
  }
  child(id: string, ch: string): string | undefined {
    return this.nodes.get(id)!.children.get(ch);
  }
  add(id: string, ch: string): string {
    const nid = `${id}${ch}`;
    this.nodes.set(nid, { children: new Map(), isEnd: false });
    this.nodes.get(id)!.children.set(ch, nid);
    return nid;
  }
  ref(id: string | undefined): string | undefined {
    if (id === undefined) return undefined;
    const p = id.slice(2);
    return p ? `TrieNode("${p}")` : "TrieNode(root)";
  }
  words(): string[] {
    const out: string[] = [];
    const walk = (id: string) => {
      const n = this.nodes.get(id)!;
      if (n.isEnd) out.push(id.slice(2));
      for (const c of [...n.children.keys()].sort()) walk(n.children.get(c)!);
    };
    walk("p:");
    return out;
  }
  struct(o: { pointers?: Record<string, string | undefined>; tones?: Record<string, CellTone> } = {}): TreeStructure {
    return {
      kind: "tree",
      id: "trie",
      label: "trie",
      layout: "nary",
      root: "p:",
      nodes: [...this.nodes.entries()].map(([id, n]) => ({
        id,
        label: id === "p:" ? "·" : id.slice(-1),
        children: [...n.children.keys()].sort().map((c) => n.children.get(c)!),
        ...(n.isEnd ? { sub: "end" } : {}),
      })),
      tones: { ...Object.fromEntries([...this.nodes.entries()].filter(([, n]) => n.isEnd).map(([id]) => [id, "sorted" as CellTone])), ...(o.tones ?? {}) },
      pointers: Object.entries(o.pointers ?? {})
        .filter((e): e is [string, string] => e[1] !== undefined)
        .map(([name, target]) => ({ name, target })),
    };
  }
}
