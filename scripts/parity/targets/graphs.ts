import { traceBfs } from "../../../src/algorithms/bfs/trace";
import { traceDfs } from "../../../src/algorithms/dfs/trace";
import { buildMinHeap } from "../../../src/algorithms/heap";
import { traceHeapExtract } from "../../../src/algorithms/heap-extract/trace";
import { traceHeapInsert } from "../../../src/algorithms/heap-insert/trace";
import { adjacency, graphSchema, heapSchema, trieSchema, type GraphInput, type HeapInput, type TrieInput } from "../../../src/algorithms/problems/trees";
import { traceTrieInsert } from "../../../src/algorithms/trie-insert/trace";
import { traceTrieSearch } from "../../../src/algorithms/trie-search/trace";
import type { ParityTarget } from "../types";
import { makeCases } from "./util";

const heapCases = makeCases<HeapInput>(heapSchema, [{ values: [1] }, { values: [2, 1] }, { values: [5, 4, 3, 2, 1] }, { values: [3, 3, 3] }]);
const graphCases = makeCases<GraphInput>(graphSchema, [{ edges: [[0, 1]], start: 1 }, { edges: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5]], start: 0 }, { edges: [[0, 1], [2, 3]], start: 2 }]).map((c) => ({ ...c, graph: adjacency(c.edges) }));
const trieCases = makeCases<TrieInput>(trieSchema, [{ words: ["a"], query: "a" }, { words: ["car", "cat"], query: "ca" }, { words: ["do", "dog"], query: "do" }, { words: ["abc"], query: "abd" }]);

const pyTrie = `
def collect(n, prefix=""):
    out = [prefix] if n.is_end else []
    for c in sorted(n.children):
        out += collect(n.children[c], prefix + c)
    return out

def build(words):
    root = mod.TrieNode()
    for w in words:
        n = root
        for c in w:
            if c not in n.children:
                n.children[c] = mod.TrieNode()
            n = n.children[c]
        n.is_end = True
    return root
`;
const javaTrie = `
  static List<String> collect(TrieNode n, String prefix) {
    List<String> out = new ArrayList<>();
    if (n.isEnd) out.add(prefix);
    List<Character> keys = new ArrayList<>(n.children.keySet()); Collections.sort(keys);
    for (char c : keys) out.addAll(collect(n.children.get(c), prefix + c));
    return out;
  }
  static TrieNode build(String[] words) {
    TrieNode root = new TrieNode();
    for (String w : words) { TrieNode n = root; for (char c : w.toCharArray()) { n.children.putIfAbsent(c, new TrieNode()); n = n.children.get(c); } n.isEnd = true; }
    return root;
  }
`;
const jsCollect = (n: any, p = ""): string[] => [...(n.isEnd ? [p] : []), ...[...n.children.keys()].sort().flatMap((c: string) => jsCollect(n.children.get(c), p + c))];
const jsBuild = (m: any, words: string[]) => {
  const root = new m.TrieNode();
  for (const w of words) {
    let n = root;
    for (const c of w) {
      if (!n.children.has(c)) n.children.set(c, new m.TrieNode());
      n = n.children.get(c);
    }
    n.isEnd = true;
  }
  return root;
};

export const graphTargets: ParityTarget<any>[] = [
  {
    name: "Heap · Insert", dir: "src/algorithms/heap-insert/code", files: { javascript: "buildHeap.js", python: "build_heap.py", java: "BuildHeap.java" }, cases: heapCases, trace: traceHeapInsert,
    js: { exports: ["buildHeap"], call: (m, i: HeapInput) => m.buildHeap(i.values) }, py: { call: `mod.build_heap(inp["values"])` }, java: { call: `BuildHeap.buildHeap(J.ints(J.get(in, "values")))` },
  },
  {
    name: "Heap · Extract", dir: "src/algorithms/heap-extract/code", files: { javascript: "extractAll.js", python: "extract_all.py", java: "ExtractAll.java" },
    cases: heapCases.map((c) => ({ ...c, heap: buildMinHeap(c.values) })), trace: traceHeapExtract,
    js: { exports: ["extractAll"], call: (m, i: HeapInput & { heap: number[] }) => m.extractAll([...i.heap]) }, py: { call: `mod.extract_all(inp["heap"])` }, java: { call: `ExtractAll.extractAll(J.list(J.get(in, "heap")))` },
  },
  {
    name: "Graph · BFS", dir: "src/algorithms/bfs/code", files: { javascript: "bfs.js", python: "bfs.py", java: "Bfs.java" }, cases: graphCases, trace: traceBfs,
    js: { exports: ["bfs"], call: (m, i: GraphInput & { graph: number[][] }) => m.bfs(i.graph, i.start) }, py: { call: `mod.bfs(inp["graph"], inp["start"])` }, java: { call: `Bfs.bfs(J.intss(J.get(in, "graph")), J.i(J.get(in, "start")))` },
  },
  {
    name: "Graph · DFS", dir: "src/algorithms/dfs/code", files: { javascript: "dfs.js", python: "dfs.py", java: "Dfs.java" }, cases: graphCases, trace: traceDfs,
    js: { exports: ["dfs"], call: (m, i: GraphInput & { graph: number[][] }) => m.dfs(i.graph, i.start) }, py: { call: `mod.dfs(inp["graph"], inp["start"])` }, java: { call: `Dfs.dfs(J.intss(J.get(in, "graph")), J.i(J.get(in, "start")))` },
  },
  {
    name: "Trie · Insert", dir: "src/algorithms/trie-insert/code", files: { javascript: "insertAll.js", python: "insert_all.py", java: "InsertAll.java" }, cases: trieCases, trace: traceTrieInsert,
    js: { exports: ["TrieNode", "insertAll"], call: (m, i: TrieInput) => jsCollect(m.insertAll(i.words)) }, py: { call: `collect(mod.insert_all(inp["words"]))`, prelude: pyTrie }, java: { call: `collect(InsertAll.insertAll(J.strs(J.get(in, "words"))), "")`, helpers: javaTrie },
  },
  {
    name: "Trie · Search", dir: "src/algorithms/trie-search/code", files: { javascript: "search.js", python: "search.py", java: "TrieSearch.java" }, cases: trieCases, trace: traceTrieSearch,
    js: { exports: ["TrieNode", "search"], call: (m, i: TrieInput) => m.search(jsBuild(m, [...i.words]), i.query) }, py: { call: `mod.search(build(inp["words"]), inp["query"])`, prelude: pyTrie }, java: { call: `TrieSearch.search(build(J.strs(J.get(in, "words"))), J.s(J.get(in, "query")))`, helpers: javaTrie },
  },
];
