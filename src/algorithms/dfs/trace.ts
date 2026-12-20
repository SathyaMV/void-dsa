import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { arrayStruct, assign, checkOp, type LoopState, loopVarS, ret, vars } from "../kit";
import { adjValue, edgeKey, graphStruct } from "../graph";
import { adjacency, type GraphInput } from "../problems/trees";

export function traceDfs(input: GraphInput): Trace {
  const r = new Recorder();
  const adj = adjacency(input.edges);
  const { start } = input;
  let visited: number[] | undefined, stack: { id: string; value: number }[] | undefined, order: number[] | undefined;
  let node: number | undefined, nodeLive = false;
  let k: number | undefined, pyK: number | undefined, kS: LoopState = "none";
  let nb: number | undefined, nbLive = false;
  let seq = 0, edgeChecks = 0;
  const tree: Record<string, CellTone> = {};
  const parentOf = new Map<number, number>();
  const snap = (stepId: string, o: Op[], focus: string[], extra: { node?: Record<number, CellTone>; edge?: Record<string, CellTone> } = {}) => {
    const tones: Record<number, CellTone> = {};
    for (const s of stack ?? []) tones[s.value] = "queued";
    for (const v of visited ?? []) tones[v] = "visited";
    if (node !== undefined && nodeLive) tones[node] = "active";
    r.step(stepId, {
      vars: vars({
        graph: [adjValue(adj), "map<int,int[]>"],
        start: [start, "int"],
        visited: [visited ? [...visited].sort((a, b) => a - b) : undefined, "set<int>"],
        stack: [stack ? stack.map((s) => s.value) : undefined, "stack<int>"],
        order: [order ? [...order] : undefined, "list<int>"],
        node: [node, "int", { ended: !nodeLive }],
        k: loopVarS(k, pyK, kS),
        nb: [nb, "int", { ended: !nbLive }],
      }),
      ops: o,
      focus,
      viz: {
        structures: [
          graphStruct(adj, { tones: { ...tones, ...(extra.node ?? {}) }, edgeTones: { ...tree, ...(extra.edge ?? {}) }, pointers: { node: nodeLive ? node : undefined, nb: nbLive ? nb : undefined } }),
          ...(stack ? [{ kind: "stack" as const, id: "stack", label: "stack", items: stack.map((s) => ({ ...s })), tones: {} }] : []),
          arrayStruct({ id: "order", label: "order (visit order)", values: order ? [...order] : [], emptyText: order ? "empty" : "not created yet" }),
        ],
        badges: [],
        stats: [{ label: "Visited", value: order?.length ?? 0 }, { label: "Edge checks", value: edgeChecks }, { label: "Vertices", value: adj.length }],
      },
    });
  };
  r.call("dfs", { start });
  snap("enter", [{ type: "call", fn: "dfs" }], [`node:v${start}`]);
  visited = [];
  snap("init-visited", assign("visited"), []);
  stack = [{ id: `s${seq++}`, value: start }];
  snap("init-stack", assign("stack"), ["struct:stack"]);
  order = [];
  snap("init-order", assign("order"), ["array:order"]);
  for (;;) {
    nodeLive = false;
    nbLive = false;
    if (k !== undefined) kS = "ended";
    const has = stack.length > 0;
    snap("loop", [checkOp(`stack has ${stack.length} item(s)`, has)], ["struct:stack"]);
    if (!has) break;
    node = (stack.pop() as { value: number }).value;
    nodeLive = true;
    snap("pop", assign("node", "stack"), [`node:v${node}`, "stack:top"]);
    const seen = visited.includes(node);
    snap("check-visited", [checkOp(`${node} already visited`, seen)], [`node:v${node}`]);
    if (seen) {
      snap("skip", [], [`node:v${node}`]);
      continue;
    }
    visited.push(node);
    if (parentOf.has(node)) tree[edgeKey(parentOf.get(node) as number, node)] = "active";
    snap("mark", assign("visited"), [`node:v${node}`]);
    order.push(node);
    snap("visit", assign("order"), [`order[${order.length - 1}]`]);
    const ns = adj[node] ?? [];
    for (k = ns.length - 1; ; k--) {
      const more = k >= 0;
      kS = more ? "loop" : "check-fail";
      if (more) pyK = k;
      nbLive = false;
      snap("neighbors", [checkOp(`${k} >= 0`, more)], [`node:v${node}`]);
      if (!more) break;
      nb = ns[k] as number;
      nbLive = true;
      snap("pick", assign("nb"), [`node:v${nb}`, `edge:${edgeKey(node, nb)}`], { edge: { [edgeKey(node, nb)]: "compare" } });
      edgeChecks++;
      const fresh = !visited.includes(nb);
      snap("check", [checkOp(`${nb} not visited`, fresh)], [`node:v${nb}`], { node: { [nb]: fresh ? "new" : "muted" }, edge: { [edgeKey(node, nb)]: "compare" } });
      if (fresh) {
        stack.push({ id: `s${seq++}`, value: nb });
        parentOf.set(nb, node);
        snap("push", assign("stack"), ["stack:top", `node:v${nb}`]);
      }
    }
    kS = "ended";
    nbLive = false;
  }
  snap("return", [ret([...order])], ["array:order"]);
  r.ret();
  return r.finish([...order]);
}
