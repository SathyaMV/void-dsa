import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { arrayStruct, assign, checkOp, ret, vars } from "../kit";
import { adjValue, edgeKey, graphStruct } from "../graph";
import { adjacency, type GraphInput } from "../problems/trees";

export function traceBfs(input: GraphInput): Trace {
  const r = new Recorder();
  const adj = adjacency(input.edges);
  const { start } = input;
  let visited: number[] | undefined, queue: number[] | undefined, order: number[] | undefined;
  let node: number | undefined, nodeLive = false;
  let nb: number | undefined, nbLive = false;
  const tree: Record<string, CellTone> = {};
  let edgeChecks = 0;
  const snap = (stepId: string, o: Op[], focus: string[], extra: { node?: Record<number, CellTone>; edge?: Record<string, CellTone> } = {}) => {
    const tones: Record<number, CellTone> = {};
    for (const v of visited ?? []) tones[v] = "queued";
    for (const v of order ?? []) tones[v] = "visited";
    if (node !== undefined && nodeLive) tones[node] = "active";
    r.step(stepId, {
      vars: vars({
        graph: [adjValue(adj), "map<int,int[]>"],
        start: [start, "int"],
        visited: [visited ? [...visited].sort((a, b) => a - b) : undefined, "set<int>"],
        queue: [queue ? [...queue] : undefined, "queue<int>"],
        order: [order ? [...order] : undefined, "list<int>"],
        node: [node, "int", { ended: !nodeLive }],
        nb: [nb, "int", { ended: !nbLive }],
      }),
      ops: o,
      focus,
      viz: {
        structures: [
          graphStruct(adj, { tones: { ...tones, ...(extra.node ?? {}) }, edgeTones: { ...tree, ...(extra.edge ?? {}) }, pointers: { node: nodeLive ? node : undefined, nb: nbLive ? nb : undefined } }),
          ...(queue ? [{ kind: "queue" as const, id: "queue", label: "queue", items: queue.map((v, k) => ({ id: `q${v}-${k}`, value: v })), tones: {} }] : []),
          arrayStruct({ id: "order", label: "order (visit order)", values: order ? [...order] : [], emptyText: order ? "empty" : "not created yet" }),
        ],
        badges: [],
        stats: [{ label: "Visited", value: order?.length ?? 0 }, { label: "Edge checks", value: edgeChecks }, { label: "Vertices", value: adj.length }],
      },
    });
  };
  // Queue items need stable ids even when values repeat over time.
  const qIds: string[] = [];
  let qSeq = 0;
  r.call("bfs", { start });
  snap("enter", [{ type: "call", fn: "bfs" }], [`node:v${start}`]);
  visited = [start];
  snap("init-visited", assign("visited"), [`node:v${start}`]);
  queue = [start];
  qIds.push(`q${qSeq++}`);
  snap("init-queue", assign("queue"), ["struct:queue"]);
  order = [];
  snap("init-order", assign("order"), ["array:order"]);
  for (;;) {
    nodeLive = false;
    nbLive = false;
    const has = queue.length > 0;
    snap("loop", [checkOp(`queue has ${queue.length} item(s)`, has)], ["struct:queue"]);
    if (!has) break;
    node = queue.shift() as number;
    qIds.shift();
    nodeLive = true;
    snap("dequeue", assign("node", "queue"), [`node:v${node}`, "queue:front"]);
    order.push(node);
    snap("visit", assign("order"), [`node:v${node}`, `order[${order.length - 1}]`]);
    const ns = adj[node] ?? [];
    for (let k = 0; ; k++) {
      const more = k < ns.length;
      if (more) {
        nb = ns[k] as number;
        nbLive = true;
      } else nbLive = false;
      snap("neighbors", [checkOp(`more neighbours of ${node}`, more)], more ? [`node:v${nb}`, `edge:${edgeKey(node, nb as number)}`] : [`node:v${node}`], more ? { edge: { [edgeKey(node, nb as number)]: "compare" } } : {});
      if (!more) break;
      edgeChecks++;
      const fresh = !visited.includes(nb as number);
      snap("check", [checkOp(`${nb} not visited`, fresh)], [`node:v${nb}`], { node: { [nb as number]: fresh ? "new" : "muted" }, edge: { [edgeKey(node, nb as number)]: "compare" } });
      if (fresh) {
        visited.push(nb as number);
        tree[edgeKey(node, nb as number)] = "active";
        snap("mark", assign("visited"), [`node:v${nb}`]);
        queue.push(nb as number);
        qIds.push(`q${qSeq++}`);
        snap("enqueue", assign("queue"), ["queue:rear", `node:v${nb}`]);
      }
    }
  }
  snap("return", [ret([...order])], ["array:order"]);
  r.ret();
  return r.finish([...order]);
}
