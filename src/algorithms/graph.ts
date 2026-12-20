import type { CellTone, GraphStructure } from "../engine/types";

/** Layered layout: BFS levels from vertex 0, so the picture stays put when the start vertex changes. */
export function graphLayout(adj: readonly (readonly number[])[]): { id: string; label: string; x: number; y: number }[] {
  const n = adj.length;
  const level = new Array<number>(n).fill(-1);
  const layers: number[][] = [];
  for (let s = 0; s < n; s++) {
    if (level[s] !== -1 || (adj[s]?.length ?? 0) === 0) continue;
    const base = layers.length;
    level[s] = base;
    const q = [s];
    while (q.length) {
      const u = q.shift() as number;
      (layers[level[u] as number] ??= []).push(u);
      for (const v of adj[u] ?? []) if (level[v] === -1) { level[v] = (level[u] as number) + 1; q.push(v); }
    }
  }
  const depth = Math.max(1, layers.length - 1);
  const out: { id: string; label: string; x: number; y: number }[] = [];
  layers.forEach((layer, d) => layer.forEach((u, k) => out.push({ id: `v${u}`, label: String(u), x: (k + 1) / (layer.length + 1), y: layers.length === 1 ? 0.5 : d / depth })));
  return out;
}

export function graphStruct(adj: readonly (readonly number[])[], o: { tones?: Record<number, CellTone>; edgeTones?: Record<string, CellTone>; pointers?: Record<string, number | undefined> } = {}): GraphStructure {
  const edges: { from: string; to: string }[] = [];
  adj.forEach((ns, a) => ns.forEach((b) => a < b && edges.push({ from: `v${a}`, to: `v${b}` })));
  return {
    kind: "graph",
    id: "graph",
    label: "graph",
    directed: false,
    nodes: graphLayout(adj),
    edges,
    tones: Object.fromEntries(Object.entries(o.tones ?? {}).map(([k, t]) => [`v${k}`, t])),
    edgeTones: o.edgeTones ?? {},
    pointers: Object.entries(o.pointers ?? {})
      .filter((e): e is [string, number] => e[1] !== undefined)
      .map(([name, v]) => ({ name, target: `v${v}` })),
  };
}

export const edgeKey = (a: number, b: number) => (a < b ? `v${a}->v${b}` : `v${b}->v${a}`);
export const adjValue = (adj: readonly (readonly number[])[]) => Object.fromEntries(adj.map((ns, k) => [String(k), [...ns]]));
