/**
 * Builds a visualization from the variables of the learner's running code.
 *
 * Without hand-written traces we can't know what a variable means, so the
 * visualizer infers it from shape, names and usage:
 *  - objects with `next` → a linked list; with `left`/`right` → a binary tree;
 *    with `children` + an end flag → a trie;
 *  - a list of int lists named graph/adj (or that looks like one) → a graph,
 *    coloured by visited/seen sets and the queue or stack;
 *  - arrays and lists → cells (bars inside sort functions), with pointers for
 *    int variables used to index them (arr[mid]) or named like indexes;
 *    left/right, lo/hi... pairs draw the active range;
 *  - stack/queue-named lists and Java Stack/Deque/Queue → stacks and queues;
 *  - dicts/maps/sets → tables.
 * Structures are built from every frame on the call stack (so recursion still
 * sees the whole tree), pointers only from the running function.
 */
import { graphLayout } from "../algorithms/graph";
import type { CellTone, LanguageId, Structure, Value, VizFrame } from "../engine/types";
import { formatRValue } from "../engine/format";
import type { RawFrame, RValue } from "./types";

type Obj = Extract<RValue, { $t: "obj" }>;
type List = Extract<RValue, { $t: "list" }>;
type MapV = Extract<RValue, { $t: "map" }>;
type SetV = Extract<RValue, { $t: "set" }>;

const INDEX_NAMES = /^(i|j|k|l|r|lo|hi|low|high|left|right|mid|start|end|begin|slow|fast|p|q|ptr|idx|index|pos|cur|curr|write|read|w|top|front|rear|pivot|m|n1|n2|a|b|x|y|smallest|largest|minIdx|min_idx|maxIdx|max_idx|parent|child)$/;
const RANGE_PAIRS: [RegExp, RegExp][] = [
  [/^(left|l)$/, /^(right|r)$/],
  [/^lo$/, /^hi$/],
  [/^low$/, /^high$/],
  [/^(start|begin)$/, /^end$/],
];
const NODE_PTR = /^(head|tail|prev|curr?|current|node|next|nxt|fast|slow|p|q|dummy|temp|tmp|root|succ|parent|child|left|right|runner|first|second|newHead|new_head)$/i;
const GRAPH_NAMES = /^(graph|adj|adjacency|adj_list|adjList|neighbors|g)$/;
const VISITED_NAMES = /^(visited|seen|marked|explored|done)$/i;
const STACK_NAMES = /stack|^st$|^stk$/i;
const QUEUE_NAMES = /queue|^q$|^dq$|frontier/i;
const CURRENT_NODE = /^(node|u|v|cur|curr|current|vertex|nb|neighbor|neighbour|nxt|next)$/;

const isPrim = (v: RValue): boolean => v === null || typeof v !== "object" || v.$t === "char" || v.$t === "float";
const primVal = (v: RValue): Value => (v === null || typeof v !== "object" ? (v as Value) : v.$t === "char" ? (v.v as string) : v.$t === "float" ? (v.v as number) : null);
const intOf = (v: RValue | undefined): number | null => (typeof v === "number" && Number.isInteger(v) ? v : null);

export interface AutoVizInput {
  readonly frames: readonly RawFrame[];
  readonly lang: LanguageId;
  readonly code: string;
  readonly lineText: string;
  /** Arrays from the previous step, to colour changed cells. */
  readonly prevArrays?: ReadonlyMap<string, readonly Value[]>;
  readonly returned?: RValue;
}

export interface AutoVizOutput {
  readonly viz: VizFrame;
  readonly focus: string[];
  readonly arrays: Map<string, Value[]>;
}

/** Index of every heap object by id, across all frames. */
function heapOf(frames: readonly RawFrame[]): Map<number, RValue> {
  const heap = new Map<number, RValue>();
  const walk = (v: RValue) => {
    if (!v || typeof v !== "object") return;
    switch (v.$t) {
      case "list":
      case "set":
        if (!heap.has(v.id)) heap.set(v.id, v);
        v.items.forEach(walk);
        break;
      case "map":
        if (!heap.has(v.id)) heap.set(v.id, v);
        v.entries.forEach(([k, x]) => {
          walk(k);
          walk(x);
        });
        break;
      case "obj":
        if (!heap.has(v.id)) heap.set(v.id, v);
        Object.values(v.fields).forEach(walk);
        break;
    }
  };
  for (const f of frames) for (const v of f.vars) walk(v.value);
  return heap;
}

export function autoViz(input: AutoVizInput): AutoVizOutput {
  const { frames, lang } = input;
  const top = frames[frames.length - 1];
  const heap = heapOf(frames);
  const deref = (v: RValue): RValue => (v && typeof v === "object" && v.$t === "ref" ? (heap.get(v.id) ?? v) : v);
  const vars = top?.vars ?? [];
  const varMap = new Map(vars.map((v) => [v.name, deref(v.value)]));
  const lineIds = new Set(input.lineText.match(/[A-Za-z_]\w*/g) ?? []);
  const fnName = top?.fn ?? "";
  const structures: Structure[] = [];
  const focus: string[] = [];
  const used = new Set<string>();
  const arrays = new Map<string, Value[]>();
  const label = (o: Obj): string => {
    const f = o.fields;
    for (const k of ["val", "value", "data", "key", "label", "name"]) if (k in f && isPrim(f[k]!)) return formatRValue(primVal(f[k]!) as Value, lang).replace(/^['"]|['"]$/g, "");
    const firstPrim = Object.values(f).find(isPrim);
    return firstPrim !== undefined ? String(primVal(firstPrim)) : "•";
  };
  const asObj = (v: RValue): Obj | null => {
    const d = deref(v);
    return d && typeof d === "object" && d.$t === "obj" ? d : null;
  };

  // ---------------------------------------------------------------- trees
  const isTree = (o: Obj | null) => !!o && "left" in o.fields && "right" in o.fields;
  const treeVars = vars.filter((v) => isTree(asObj(v.value)));
  const allTreeRoots = frames.flatMap((f) => f.vars).map((v) => asObj(v.value)).filter((o): o is Obj => isTree(o));
  if (allTreeRoots.length) {
    const nodes = new Map<number, Obj>();
    const children = new Set<number>();
    const visit = (o: Obj | null) => {
      if (!o || nodes.has(o.id)) return;
      nodes.set(o.id, o);
      for (const k of ["left", "right"]) {
        const c = asObj(o.fields[k] ?? null);
        if (c) {
          children.add(c.id);
          visit(c);
        }
      }
    };
    allTreeRoots.forEach(visit);
    const roots = [...nodes.values()].filter((o) => !children.has(o.id));
    const rootVar = frames.flatMap((f) => f.vars).find((v) => /^root$/i.test(v.name) && isTree(asObj(v.value)));
    const root = rootVar ? asObj(rootVar.value)! : roots[0];
    if (root) {
      const out: { id: string; label: string; children: (string | null)[] }[] = [];
      const seen = new Set<number>();
      const add = (o: Obj) => {
        if (seen.has(o.id)) return;
        seen.add(o.id);
        const l = asObj(o.fields.left ?? null);
        const r = asObj(o.fields.right ?? null);
        out.push({ id: `n${o.id}`, label: label(o), children: [l ? `n${l.id}` : null, r ? `n${r.id}` : null] });
        if (l) add(l);
        if (r) add(r);
      };
      add(root);
      const pointers = treeVars.filter((v) => seen.has(asObj(v.value)!.id)).map((v) => ({ name: v.name, target: `n${asObj(v.value)!.id}` }));
      const tones: Record<string, CellTone> = {};
      for (const v of treeVars) if (lineIds.has(v.name)) {
        tones[`n${asObj(v.value)!.id}`] = "active";
        focus.push(`node:n${asObj(v.value)!.id}`);
      }
      structures.push({ kind: "tree", id: "tree", label: rootVar?.name ?? "tree", layout: "binary", root: `n${root.id}`, nodes: out, tones, pointers });
      for (const v of frames.flatMap((f) => f.vars)) if (isTree(asObj(v.value))) used.add(v.name);
    }
  }

  // ---------------------------------------------------------------- tries / n-ary
  const isTrie = (o: Obj | null) => {
    if (!o || !("children" in o.fields)) return false;
    const c = deref(o.fields.children!);
    return !!c && typeof c === "object" && (c.$t === "map" || c.$t === "list" || c.$t === "obj");
  };
  const trieVars = frames.flatMap((f) => f.vars).filter((v) => isTrie(asObj(v.value)));
  if (trieVars.length && structures.length < 4) {
    const rootVar = trieVars.find((v) => /^root$/i.test(v.name)) ?? trieVars[0]!;
    const root = asObj(rootVar.value)!;
    const out: { id: string; label: string; children: string[]; sub?: string; edge?: string }[] = [];
    const seen = new Set<number>();
    const add = (o: Obj, edge?: string) => {
      if (seen.has(o.id) || out.length > 80) return;
      seen.add(o.id);
      const c = deref(o.fields.children!);
      const kids: [string, Obj][] = [];
      if (c && typeof c === "object" && c.$t === "map") for (const [k, x] of c.entries) { const n = asObj(x); if (n) kids.push([String(primVal(k) ?? ""), n]); }
      if (c && typeof c === "object" && c.$t === "obj") for (const [k, x] of Object.entries(c.fields)) { const n = asObj(x); if (n) kids.push([k, n]); }
      if (c && typeof c === "object" && c.$t === "list") c.items.forEach((x, i) => { const n = asObj(x); if (n) kids.push([String.fromCharCode(97 + i), n]); });
      const end = o.fields.is_end ?? o.fields.isEnd ?? o.fields.end ?? o.fields.isWord ?? o.fields.is_word;
      out.push({ id: `t${o.id}`, label: edge === undefined ? "root" : edge, children: kids.map(([, n]) => `t${n.id}`), ...(end === true ? { sub: "end" } : {}), ...(edge !== undefined ? { edge } : {}) });
      for (const [k, n] of kids) add(n, k);
    };
    add(root);
    const pointers = vars.filter((v) => isTrie(asObj(v.value)) && seen.has(asObj(v.value)!.id)).map((v) => ({ name: v.name, target: `t${asObj(v.value)!.id}` }));
    structures.push({ kind: "tree", id: "trie", label: rootVar.name, layout: "nary", root: `t${root.id}`, nodes: out, tones: Object.fromEntries(pointers.filter((p) => p.name !== rootVar.name).map((p) => [p.target, "active" as CellTone])), pointers });
    for (const v of trieVars) used.add(v.name);
  }

  // ---------------------------------------------------------------- linked lists
  const isListNode = (o: Obj | null) => !!o && "next" in o.fields && !("left" in o.fields);
  const llVars = frames.flatMap((f) => f.vars).filter((v) => isListNode(asObj(v.value)));
  if (llVars.length && structures.length < 4) {
    const nodes = new Map<number, Obj>();
    const hasIncoming = new Set<number>();
    const visit = (o: Obj | null) => {
      for (let n = o; n && !nodes.has(n.id); n = asObj(n.fields.next ?? null)) {
        nodes.set(n.id, n);
        const nx = asObj(n.fields.next ?? null);
        if (nx) hasIncoming.add(nx.id);
      }
    };
    llVars.forEach((v) => visit(asObj(v.value)));
    const order: number[] = [];
    const placed = new Set<number>();
    const heads = [...nodes.values()].filter((n) => !hasIncoming.has(n.id));
    // Chains reachable from head-like variables first.
    const prio = (n: Obj) => {
      const v = vars.find((x) => asObj(x.value)?.id === n.id);
      return v && /^(head|dummy|first|l1|list1)$/i.test(v.name) ? 0 : v ? 1 : 2;
    };
    for (const h of [...heads].sort((a, b) => prio(a) - prio(b))) for (let n: Obj | null = h; n && !placed.has(n.id); n = asObj(n.fields.next ?? null)) {
      placed.add(n.id);
      order.push(n.id);
    }
    for (const n of nodes.values()) if (!placed.has(n.id)) order.push(n.id); // cycles
    const ptrs = vars
      .filter((v) => isListNode(asObj(v.value)) || (v.value === null && (NODE_PTR.test(v.name) || /Node$/.test(v.type))))
      .map((v) => ({ name: v.name, target: v.value === null ? null : `n${asObj(v.value)!.id}` }));
    const tones: Record<string, CellTone> = {};
    for (const p of ptrs) if (p.target && lineIds.has(p.name)) {
      tones[p.target] = "active";
      focus.push(`node:${p.target}`);
    }
    structures.push({
      kind: "linkedList",
      id: "list",
      label: llVars.find((v) => /head/i.test(v.name))?.name ?? "linked list",
      nodes: order.map((id) => {
        const o = nodes.get(id)!;
        const nx = asObj(o.fields.next ?? null);
        return { id: `n${id}`, value: label(o), next: nx ? `n${nx.id}` : null };
      }),
      order: order.map((id) => `n${id}`),
      pointers: ptrs,
      tones,
    });
    for (const v of llVars) used.add(v.name);
    for (const p of ptrs) used.add(p.name);
  }

  // ---------------------------------------------------------------- graphs
  const asAdj = (v: RValue): number[][] | null => {
    const d = deref(v);
    if (!d || typeof d !== "object") return null;
    let rows: RValue[] | null = null;
    if (d.$t === "list") rows = d.items as RValue[];
    else if (d.$t === "map") {
      const keys = d.entries.map(([k]) => intOf(k));
      if (keys.some((k) => k === null)) return null;
      const n = Math.max(-1, ...(keys as number[])) + 1;
      const out: number[][] = Array.from({ length: n }, () => []);
      for (const [k, x] of d.entries) {
        const r = deref(x);
        if (!r || typeof r !== "object" || (r.$t !== "list" && r.$t !== "set")) return null;
        out[k as number] = r.items.map(intOf).filter((y): y is number => y !== null);
      }
      return out;
    }
    if (!rows || !rows.length) return null;
    const out: number[][] = [];
    for (const r0 of rows) {
      const r = deref(r0);
      if (!r || typeof r !== "object" || r.$t !== "list") return null;
      const ints = r.items.map(intOf);
      if (ints.some((x) => x === null || x < 0 || x >= rows!.length)) return null;
      out.push(ints as number[]);
    }
    return out;
  };
  const graphVar = vars.find((v) => GRAPH_NAMES.test(v.name) && asAdj(v.value)) ?? frames.flatMap((f) => f.vars).find((v) => GRAPH_NAMES.test(v.name) && asAdj(v.value));
  if (graphVar && structures.length < 4) {
    const adj = asAdj(graphVar.value)!;
    const tones: Record<string, CellTone> = {};
    const setItems = (v: RValue) => {
      const d = deref(v);
      return d && typeof d === "object" && (d.$t === "set" || d.$t === "list") ? d.items.map(intOf).filter((x): x is number => x !== null) : [];
    };
    for (const v of vars) {
      if (VISITED_NAMES.test(v.name)) {
        const d = deref(v.value);
        if (d && typeof d === "object" && d.$t === "list" && d.items.every((x) => typeof x === "boolean")) d.items.forEach((b, i) => b && (tones[`v${i}`] = "visited"));
        else setItems(v.value).forEach((x) => (tones[`v${x}`] = "visited"));
        used.add(v.name);
      }
    }
    for (const v of vars) if (STACK_NAMES.test(v.name) || QUEUE_NAMES.test(v.name)) setItems(v.value).forEach((x) => (tones[`v${x}`] = "queued"));
    const pointers: { name: string; target: string }[] = [];
    for (const v of vars) {
      const x = intOf(v.value);
      if (x !== null && x >= 0 && x < adj.length && (CURRENT_NODE.test(v.name) || v.name === "start" || v.name === "src")) {
        pointers.push({ name: v.name, target: `v${x}` });
        if (lineIds.has(v.name)) {
          tones[`v${x}`] = "active";
          focus.push(`node:v${x}`);
        }
      }
    }
    const edges: { from: string; to: string }[] = [];
    const directed = adj.some((ns, a) => ns.some((b) => !(adj[b] ?? []).includes(a)));
    adj.forEach((ns, a) => ns.forEach((b) => (directed || a < b) && edges.push({ from: `v${a}`, to: `v${b}` })));
    const layout = graphLayout(directed ? adj.map((ns, a) => [...new Set([...ns, ...adj.flatMap((m, b) => (m.includes(a) ? [b] : []))])]) : adj);
    const placed = new Set(layout.map((n) => n.id));
    adj.forEach((_, i) => !placed.has(`v${i}`) && layout.push({ id: `v${i}`, label: String(i), x: (i + 1) / (adj.length + 1), y: 1 }));
    structures.push({ kind: "graph", id: "graph", label: graphVar.name, directed, nodes: layout, edges, tones, edgeTones: {}, pointers });
    used.add(graphVar.name);
  }

  // ---------------------------------------------------------------- arrays, stacks, queues
  const intVars = vars.filter((v) => intOf(v.value) !== null);
  const usedAsIndex = (arr: string, v: string) =>
    new RegExp(`\\b${arr}\\s*(\\[[^\\]]*\\b${v}\\b|\\.(get|charAt|set|remove|pop|insert)\\s*\\([^)]*\\b${v}\\b)`).test(input.code) ||
    new RegExp(`\\b${arr}\\s*\\[[^\\]]*\\]\\s*\\[[^\\]]*\\b${v}\\b`).test(input.code);
  const listLike = vars
    .filter((v) => !used.has(v.name))
    .map((v) => ({ v, d: deref(v.value) }))
    .filter((x): x is { v: (typeof vars)[number]; d: List } => !!x.d && typeof x.d === "object" && x.d.$t === "list");
  const stringsIndexed = vars.filter((v) => typeof v.value === "string" && (v.value as string).length <= 40 && intVars.some((iv) => usedAsIndex(v.name, iv.name)));

  const candidates: Structure[] = [];
  const arrayFrom = (name: string, values: Value[], isPrimary: boolean, _cls: string) => {
    const pointers: { name: string; index: number }[] = [];
    for (const iv of intVars) {
      if (iv.name === name) continue;
      const idx = intOf(iv.value)!;
      const byUse = usedAsIndex(name, iv.name);
      if (!(byUse || (isPrimary && INDEX_NAMES.test(iv.name)))) continue;
      if (idx < -1 || idx > values.length) continue;
      pointers.push({ name: iv.name, index: idx });
    }
    let range: [number, number] | undefined;
    for (const [a, b] of RANGE_PAIRS) {
      const lo = pointers.find((p) => a.test(p.name));
      const hi = pointers.find((p) => b.test(p.name));
      if (lo && hi && lo.index <= hi.index && lo.index >= 0 && hi.index < values.length) {
        range = [lo.index, hi.index];
        break;
      }
    }
    const tones: Record<number, CellTone> = {};
    const prev = input.prevArrays?.get(name);
    if (prev && prev.length === values.length) {
      const diff = values.map((x, i) => (JSON.stringify(x) !== JSON.stringify(prev[i]) ? i : -1)).filter((i) => i >= 0);
      if (diff.length === 2 && JSON.stringify(values[diff[0]!]) === JSON.stringify(prev[diff[1]!]) && JSON.stringify(values[diff[1]!]) === JSON.stringify(prev[diff[0]!])) diff.forEach((i) => (tones[i] = "swap"));
      else diff.forEach((i) => (tones[i] = "new"));
    }
    // Cells indexed on this line.
    const re = new RegExp(`\\b${name}\\s*\\[\\s*([A-Za-z_]\\w*)\\s*([+-]\\s*\\d+)?\\s*\\]`, "g");
    for (const m of input.lineText.matchAll(re)) {
      const base = intOf(varMap.get(m[1]!) ?? undefined);
      if (base === null) continue;
      const i = base + (m[2] ? Number(m[2].replace(/\s/g, "")) : 0);
      if (i >= 0 && i < values.length) {
        tones[i] ??= "compare";
        focus.push(`${name}[${i}]`);
      }
    }
    for (const p of pointers) if (lineIds.has(p.name)) focus.push(`pointer:${p.name}`);
    const counts = new Map<string, number>();
    const ids = values.map((x) => {
      const key = JSON.stringify(x);
      const c = counts.get(key) ?? 0;
      counts.set(key, c + 1);
      return `${key}#${c}`;
    });
    const bars = /sort|heap|partition/i.test(fnName) && values.length > 1 && values.every((x) => typeof x === "number");
    arrays.set(name, values);
    return {
      kind: "array" as const,
      id: name,
      label: name,
      values,
      ids,
      pointers,
      tones,
      ...(range ? { range, rangeLabel: "range" } : {}),
      ...(bars ? { display: "bars" as const } : {}),
    };
  };

  const primaryName = listLike.find((x) => x.d.items.every(isPrim) && x.d.items.length > 0)?.v.name;
  for (const { v, d } of listLike) {
    const items = d.items as RValue[];
    const cls = d.cls;
    const isStack = cls === "Stack" || (STACK_NAMES.test(v.name) && !/queue/i.test(v.name));
    const isQueue = !isStack && (cls === "deque" || /Queue/.test(v.type) || ((cls === "ArrayDeque" || cls === "LinkedList" || cls === "Array" || cls === "list") && QUEUE_NAMES.test(v.name)));
    if (isStack || isQueue) {
      // Java's ArrayDeque/LinkedList push to the front: their front is the stack's top.
      const frontIsTop = isStack && (cls === "ArrayDeque" || cls === "LinkedList");
      const ordered = frontIsTop ? [...items].reverse() : items;
      const vals = ordered.map((x) => (isPrim(x) ? primVal(x) : formatRValue(x as Value, lang)));
      const seenIds = new Map<string, number>();
      const structItems = vals.map((x, i) => {
        const k = JSON.stringify(x);
        const c = seenIds.get(k) ?? 0;
        seenIds.set(k, c + 1);
        return { id: `${v.name}-${frontIsTop ? vals.length - 1 - i : i}-${k}`, value: x };
      });
      if (lineIds.has(v.name)) focus.push(`struct:${v.name}`);
      candidates.push(isStack ? { kind: "stack", id: v.name, label: v.name, items: structItems, tones: {} } : { kind: "queue", id: v.name, label: v.name, items: structItems, tones: {} });
      continue;
    }
    if (items.length > 64) continue;
    if (items.every(isPrim)) {
      candidates.push(arrayFrom(v.name, items.map(primVal), v.name === primaryName, cls));
      continue;
    }
    // 2-D: rows of primitives → a table (DP grids, query lists...).
    const rows = items.map(deref);
    if (rows.length <= 16 && rows.every((r) => r && typeof r === "object" && r.$t === "list" && r.items.every(isPrim) && r.items.length <= 16)) {
      candidates.push({ kind: "hashMap", id: v.name, label: v.name, mode: "table", entries: rows.map((r, i) => ({ key: i, value: (r as List).items.map(primVal) as Value })), tones: {} });
      continue;
    }
    // Lists of objects: show their short form.
    candidates.push(arrayFrom(v.name, items.map((x) => (isPrim(x) ? primVal(x) : formatRValue(x as Value, lang))), false, cls));
  }
  for (const s of stringsIndexed) candidates.push(arrayFrom(s.name, [...(s.value as string)], false, "string"));

  // ---------------------------------------------------------------- maps and sets
  for (const v of vars) {
    if (used.has(v.name)) continue;
    const d = deref(v.value);
    if (!d || typeof d !== "object") continue;
    if (d.$t === "map" && (d as MapV).entries.length <= 30) {
      const prevKeys = input.prevArrays?.get(`map:${v.name}`);
      const entries = (d as MapV).entries.map(([k, x]) => ({ key: primVal(isPrim(k) ? k : null) ?? formatRValue(k as Value, lang), value: isPrim(x) ? primVal(x) : formatRValue(x as Value, lang) }));
      const tones: Record<string, CellTone> = {};
      if (prevKeys) for (const e of entries) if (!prevKeys.some((p) => JSON.stringify(p) === JSON.stringify([e.key, e.value]))) tones[String(e.key)] = "new";
      arrays.set(`map:${v.name}`, entries.map((e) => [e.key, e.value] as Value));
      if (lineIds.has(v.name)) focus.push(`struct:${v.name}`);
      candidates.push({ kind: "hashMap", id: v.name, label: v.name, mode: "table", entries, tones });
    } else if (d.$t === "set" && (d as SetV).items.length <= 30) {
      const entries = (d as SetV).items.map((k) => ({ key: isPrim(k) ? primVal(k) : formatRValue(k as Value, lang), value: true }));
      if (lineIds.has(v.name)) focus.push(`struct:${v.name}`);
      candidates.push({ kind: "hashMap", id: v.name, label: v.name, mode: "table", entries, tones: {}, keysOnly: true });
    }
  }

  // Arrays with pointers first, then stacks/queues, then the rest.
  const score = (s: Structure) => (s.kind === "array" ? (s.pointers.length ? 0 : 2) : s.kind === "stack" || s.kind === "queue" ? 1 : 3);
  candidates.sort((a, b) => score(a) - score(b));
  for (const c of candidates) if (structures.length < 4) structures.push(c);

  const badges = input.returned !== undefined ? [{ label: "returns", value: (isPrim(input.returned) ? primVal(input.returned) : formatRValue(input.returned as Value, lang)) as Value, tone: "accent" as const }] : [];
  return { viz: { structures, badges, stats: [] }, focus: [...new Set(focus)], arrays };
}
