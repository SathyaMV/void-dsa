/**
 * Helpers the call harness (entries.ts) uses to build arguments from the problem
 * input and to turn results back into plain JSON, for user JavaScript and for
 * compiled Java alike.
 */
import * as J from "./java/lib";

export class EntryError extends Error {}

type M = Record<string, unknown>;
type Ctor = new (...args: unknown[]) => Record<string, unknown>;

const need = (m: M, cls: string, why: string): Ctor => {
  const c = m[cls];
  if (typeof c !== "function") throw new EntryError(`Your code needs a class named ${cls} (${why}).`);
  return c as Ctor;
};

/** Set by the executor: tracing is on only while the learner's function runs. */
export const hooks = { begin: () => {}, end: () => {} };
const traced = <T>(f: () => T): T => {
  hooks.begin();
  try {
    return f();
  } finally {
    hooks.end();
  }
};

export const H = {
  /** JavaScript: call a top-level function. */
  call(m: M, fn: string, ...args: unknown[]): unknown {
    const f = m[fn];
    if (typeof f !== "function") throw new EntryError(`Couldn't find a function named ${fn}. The visualizer calls ${fn}(...) with the input, so keep that name.`);
    return traced(() => (f as (...a: unknown[]) => unknown)(...args));
  },
  /** Java: call a static method of a class. */
  jcall(m: M, cls: string, fn: string, ...args: unknown[]): unknown {
    const c = m[cls] as Record<string, unknown> | undefined;
    if (typeof c !== "function") throw new EntryError(`Couldn't find a class named ${cls}. The visualizer calls ${cls}.${fn}(...) with the input, so keep the class name.`);
    const f = (c[fn] ?? c[`${fn}$${args.length}`]) as ((...a: unknown[]) => unknown) | undefined;
    if (typeof f !== "function") {
      const proto = (c as unknown as { prototype: Record<string, unknown> }).prototype;
      if (typeof proto[fn] === "function") throw new EntryError(`${cls}.${fn} must be static: the visualizer calls it without creating a ${cls} object. Declare it "public static".`);
      throw new EntryError(`Couldn't find a static method ${fn} in class ${cls}. The visualizer calls ${cls}.${fn}(...) with ${args.length} argument${args.length === 1 ? "" : "s"}.`);
    }
    return traced(() => f.apply(c, args));
  },
  ints: (a: number[]) => J.tag([...a], "int"),
  strs: (a: string[]) => J.tag([...a], "String"),
  intss: (rows: number[][]) => J.tag(rows.map((r) => J.tag([...r], "int")), "int[]"),
  jlist: (a: unknown[]) => new J.JArrayList(a),

  buildList(m: M, values: number[]) {
    const Node = need(m, "ListNode", "it builds the input list from ListNode objects");
    let head: Record<string, unknown> | null = null;
    for (let k = values.length - 1; k >= 0; k--) {
      const n = new Node(values[k]);
      n.next = head;
      head = n;
    }
    return head;
  },
  flatList(n: unknown) {
    const out: unknown[] = [];
    const seen = new Set<unknown>();
    for (let x = n as Record<string, unknown> | null; x; x = x.next as Record<string, unknown> | null) {
      if (seen.has(x)) throw new EntryError("The returned list has a cycle: some node's next points back into the list.");
      seen.add(x);
      out.push(x.val);
    }
    return out;
  },
  buildTree(m: M, values: number[]) {
    const Node = need(m, "TreeNode", "it builds the input tree from TreeNode objects");
    const ins = (n: Record<string, unknown> | null, v: number): Record<string, unknown> => {
      if (!n) return new Node(v);
      if (v < (n.val as number)) n.left = ins(n.left as Record<string, unknown> | null, v);
      else n.right = ins(n.right as Record<string, unknown> | null, v);
      return n;
    };
    let root: Record<string, unknown> | null = null;
    for (const v of values) root = ins(root, v);
    return root;
  },
  preorder(n: unknown): unknown[] {
    const out: unknown[] = [];
    const seen = new Set<unknown>();
    const go = (x: Record<string, unknown> | null | undefined) => {
      if (!x) return;
      if (seen.has(x)) throw new EntryError("The returned tree has a cycle.");
      seen.add(x);
      out.push(x.val);
      go(x.left as Record<string, unknown>);
      go(x.right as Record<string, unknown>);
    };
    go(n as Record<string, unknown>);
    return out;
  },
  buildTrie(m: M, words: string[]) {
    const Node = need(m, "TrieNode", "it builds the input trie from TrieNode objects");
    const root = new Node();
    for (const w of words) {
      let n = root;
      for (const c of w) {
        const ch = n.children as unknown;
        let next: Record<string, unknown>;
        if (ch instanceof Map) {
          if (!ch.has(c)) ch.set(c, new Node());
          next = ch.get(c);
        } else if (ch instanceof J.JHashMap) {
          if (!ch.containsKey(c)) ch.put(c, new Node());
          next = ch.get(c) as Record<string, unknown>;
        } else {
          const o = ch as Record<string, unknown>;
          if (!o[c]) o[c] = new Node();
          next = o[c] as Record<string, unknown>;
        }
        n = next;
      }
      if ("isEnd" in n) n.isEnd = true;
      else n.is_end = true;
    }
    return root;
  },
  collectTrie(n: unknown, prefix = ""): string[] {
    const node = n as Record<string, unknown>;
    if (!node) return [];
    const out = node.isEnd || node.is_end ? [prefix] : [];
    const ch = node.children as unknown;
    const entries: [string, unknown][] = ch instanceof Map ? [...ch.entries()] : ch instanceof J.JHashMap ? (ch.$entries() as [string, unknown][]) : Object.entries((ch ?? {}) as object);
    for (const [c, child] of entries.sort((a, b) => (a[0] < b[0] ? -1 : 1))) out.push(...H.collectTrie(child, prefix + c));
    return out;
  },
  buckets(b: unknown) {
    return H.plain(b, (e) => {
      const o = e as Record<string, unknown>;
      return [o.key, o.count];
    });
  },
  /** Plain JSON from JS arrays and Java collections. */
  plain(v: unknown, obj?: (o: unknown) => unknown): unknown {
    if (v === null || v === undefined) return null;
    if (typeof v !== "object") return v;
    if (Array.isArray(v)) return v.map((x) => H.plain(x, obj));
    const items = (v as { $items?: () => unknown[] }).$items;
    if (typeof items === "function") return items.call(v).map((x) => H.plain(x, obj));
    if (v instanceof J.JStringBuilder) return v.s;
    if (obj) return obj(v);
    return v;
  },
};
