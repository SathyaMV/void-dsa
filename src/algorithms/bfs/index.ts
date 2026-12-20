import { parseSource } from "../../engine/source";
import { arr, finalStat, forEachText, list, num, result } from "../kit";
import type { Approach, StepDef } from "../types";
import type { GraphInput } from "../problems/trees";
import { traceBfs } from "./trace";
import javascript from "./code/bfs.js?raw";
import java from "./code/Bfs.java?raw";
import python from "./code/bfs.py?raw";

const steps: Record<string, StepDef<GraphInput>> = {
  enter: { label: "Breadth-first search", why: "BFS explores in rings: first the start, then all its neighbours, then their neighbours, and so on. A queue makes that order happen.", explain: (e) => `Explore from vertex ${num(e, "start")}.` },
  "init-visited": { label: "Mark the start as visited", why: "visited stops us from queueing a vertex twice (graphs can have cycles).", explain: (e) => `visited = {${num(e, "start")}}.`, langNotes: { java: "Java needs two lines: create the set, then add the start.", python: "`{start}` is a set literal with one element." } },
  "init-queue": { label: "Queue the start", why: "The queue holds discovered vertices waiting to be explored, oldest first.", explain: (e) => `queue = [${num(e, "start")}].`, langNotes: { python: "`deque` gives O(1) `popleft`." } },
  "init-order": { label: "Visit order", why: "Record the order vertices are explored.", explain: () => "order = []." },
  loop: { label: "Anything waiting?", why: "When the queue is empty, everything reachable has been explored.", explain: (e) => (result(e) ? `${arr(e, "queue").length} vertex(es) waiting.` : "The queue is empty: we're done."), langNotes: { python: "An empty deque counts as false in `while queue:`." } },
  dequeue: { label: "Take the oldest", why: "First in, first out: vertices closer to the start come out first.", explain: (e) => `node = ${num(e, "node")}.`, langNotes: { javascript: "`shift()` removes the first element (O(n) for arrays).", java: "`poll()` removes the head of the queue." } },
  visit: { label: "Visit it", why: "Record the exploration order.", explain: (e) => `order = ${list(arr(e, "order"))}.` },
  neighbors: { label: "Next neighbour", why: "Look at every vertex connected to node.", explain: (e) => forEachText({ v: "nb", value: e.vars.nb?.value, holds: result(e), source: `node ${num(e, "node")}'s neighbours` }) },
  check: { label: "Seen it before?", why: "Only queue vertices we haven't discovered yet.", explain: (e) => (result(e) ? `${num(e, "nb")} is new.` : `${num(e, "nb")} was already discovered.`) },
  mark: { label: "Mark it visited now", why: "Marking when queued (not when dequeued) prevents the same vertex being queued twice.", explain: (e) => `visited now includes ${num(e, "nb")}.` },
  enqueue: { label: "Queue it", why: "It will be explored after everything already waiting.", explain: (e) => `queue = ${list(arr(e, "queue"))}.` },
  return: { label: "Return the order", why: "Vertices appear in increasing distance (number of edges) from the start.", explain: (e) => `${list(arr(e, "order"))}.` },
};

export const bfs: Approach<GraphInput> = {
  id: "bfs",
  label: "BFS (queue)",
  summary: "Explore level by level using a queue: the start, then its neighbours, then theirs.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(V + E)", average: "O(V + E)", worst: "O(V + E)", space: "O(V)", why: "Each reachable vertex is queued and dequeued once (V), and each edge is checked from both ends (2E). visited and the queue hold up to V vertices." },
  metric: finalStat("Edge checks", "edge checks"),
  run: traceBfs,
};
