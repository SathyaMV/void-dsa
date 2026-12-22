/**
 * How to call a learner's code for each approach: which function, with which
 * arguments built from the problem's input, and how to turn the return value into
 * the same plain JSON the reference trace produces (so results can be compared).
 *
 * `js` and `java` are JavaScript source run inside the worker: `(m, i, H) => …`,
 * where m holds the user's top-level names (for Java: the compiled classes), i is
 * the prepared input and H the helpers in harness.ts. `py` is a Python expression
 * over `mod` (the user's module) and `inp` (the prepared input).
 */
import { buildMinHeap } from "../algorithms/heap";
import { adjacency, type GraphInput } from "../algorithms/problems/trees";
import type { LanguageId } from "../engine/types";

export interface Entry {
  /** Derives extra arguments from the problem input (adjacency lists, a ready heap…). */
  readonly prepare?: (input: unknown) => unknown;
  readonly js: string;
  readonly java: string;
  readonly py: string;
  readonly pyPrelude?: string;
  /** What the harness calls, for "couldn't find …" messages. */
  readonly fn: Readonly<Record<LanguageId, string>>;
  /** Order doesn't matter in this answer (e.g. a pair of indexes). */
  readonly unordered?: boolean;
}

const PY_LIST = `
def build(vs):
    head = None
    for v in reversed(vs):
        node = mod.ListNode(v)
        node.next = head
        head = node
    return head

def flat(n):
    out = []
    while n is not None:
        out.append(n.val)
        n = n.next
    return out
`;

const PY_TREE = `
def build(vs):
    def ins(n, v):
        if n is None:
            return mod.TreeNode(v)
        if v < n.val:
            n.left = ins(n.left, v)
        else:
            n.right = ins(n.right, v)
        return n
    root = None
    for v in vs:
        root = ins(root, v)
    return root

def pre(n):
    return [] if n is None else [n.val] + pre(n.left) + pre(n.right)
`;

const PY_TRIE = `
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

/** Same name in JS and Java's class, snake_case in Python. */
const simple = (jsFn: string, javaCls: string, pyFn: string, args: string[], opts: { javaArgs?: string[]; pyArgs?: string[]; copy?: boolean } = {}): Entry => {
  const jsArgs = args.map((a) => (opts.copy && a === "arr" ? `[...i.arr]` : `i.${a}`));
  return {
    js: `(m, i, H) => H.call(m, ${JSON.stringify(jsFn)}, ${jsArgs.join(", ")})`,
    java: `(m, i, H) => H.jcall(m, ${JSON.stringify(javaCls)}, ${JSON.stringify(jsFn)}, ${(opts.javaArgs ?? args.map((a) => `i.${a}`)).join(", ")})`,
    py: `mod.${pyFn}(${(opts.pyArgs ?? args.map((a) => `inp["${a}"]`)).join(", ")})`,
    fn: { javascript: jsFn, java: `${javaCls}.${jsFn}`, python: pyFn },
  };
};

const ints = (k: string) => `H.ints(i.${k})`;
const strs = (k: string) => `H.strs(i.${k})`;
const intss = (k: string) => `H.intss(i.${k})`;
const jlist = (k: string) => `H.jlist(i.${k})`;

const search = (fn: string, cls: string, py: string) => simple(fn, cls, py, ["arr", "target"], { javaArgs: [ints("arr"), "i.target"] });
const sort = (fn: string, cls: string, py: string) => simple(fn, cls, py, ["arr"], { javaArgs: [ints("arr")], copy: true });
const pair = (fn: string, cls: string, py: string): Entry => ({ ...simple(fn, cls, py, ["arr", "target"], { javaArgs: [ints("arr"), "i.target"] }), unordered: true });
const window_ = simple("maxWindowSum", "MaxWindowSum", "max_window_sum", ["arr", "k"], { javaArgs: [ints("arr"), "i.k"] });
const range = simple("rangeSums", "RangeSums", "range_sums", ["arr", "queries"], { javaArgs: [ints("arr"), intss("queries")] });
const dup = simple("containsDuplicate", "ContainsDuplicate", "contains_duplicate", ["arr"], { javaArgs: [ints("arr")] });
const pal = simple("isPalindrome", "IsPalindrome", "is_palindrome", ["s"]);
const nfn = (fn: string, cls: string, py: string) => simple(fn, cls, py, ["n"]);
const coins = simple("minCoins", "MinCoins", "min_coins", ["coins", "amount"], { javaArgs: [ints("coins"), "i.amount"] });

const list = (fn: string, cls: string, py: string, args: string[], flat: boolean): Entry => {
  const rest = args.map((a) => `i.${a}`);
  const wrap = (x: string) => (flat ? `H.flatList(${x})` : x);
  const pyWrap = (x: string) => (flat ? `flat(${x})` : x);
  return {
    js: `(m, i, H) => ${wrap(`H.call(m, ${JSON.stringify(fn)}, H.buildList(m, i.values)${rest.map((r) => `, ${r}`).join("")})`)}`,
    java: `(m, i, H) => ${wrap(`H.jcall(m, ${JSON.stringify(cls)}, ${JSON.stringify(fn)}, H.buildList(m, i.values)${rest.map((r) => `, ${r}`).join("")})`)}`,
    py: pyWrap(`mod.${py}(build(inp["values"])${args.map((a) => `, inp["${a}"]`).join("")})`),
    pyPrelude: PY_LIST,
    fn: { javascript: fn, java: `${cls}.${fn}`, python: py },
  };
};

const tree = (fn: string, cls: string, py: string, withKey: boolean, mode: "build" | "pre" | "plain"): Entry => {
  const key = withKey ? ", i.key" : "";
  const pyKey = withKey ? `, inp["key"]` : "";
  if (mode === "build")
    return {
      js: `(m, i, H) => H.preorder(H.call(m, ${JSON.stringify(fn)}, i.values))`,
      java: `(m, i, H) => H.preorder(H.jcall(m, ${JSON.stringify(cls)}, ${JSON.stringify(fn)}, H.ints(i.values)))`,
      py: `pre(mod.${py}(inp["values"]))`,
      pyPrelude: PY_TREE,
      fn: { javascript: fn, java: `${cls}.${fn}`, python: py },
    };
  const wrapJs = (x: string) => (mode === "pre" ? `H.preorder(${x})` : x);
  return {
    js: `(m, i, H) => ${wrapJs(`H.call(m, ${JSON.stringify(fn)}, H.buildTree(m, i.values)${key})`)}`,
    java: `(m, i, H) => ${wrapJs(`H.jcall(m, ${JSON.stringify(cls)}, ${JSON.stringify(fn)}, H.buildTree(m, i.values)${key})`)}`,
    py: mode === "pre" ? `pre(mod.${py}(build(inp["values"])${pyKey}))` : `mod.${py}(build(inp["values"])${pyKey})`,
    pyPrelude: PY_TREE,
    fn: { javascript: fn, java: `${cls}.${fn}`, python: py },
  };
};

const graph = (fn: string, cls: string, py: string): Entry => ({
  prepare: (input) => ({ ...(input as GraphInput), graph: adjacency((input as GraphInput).edges) }),
  js: `(m, i, H) => H.call(m, ${JSON.stringify(fn)}, i.graph, i.start)`,
  java: `(m, i, H) => H.jcall(m, ${JSON.stringify(cls)}, ${JSON.stringify(fn)}, H.intss(i.graph), i.start)`,
  py: `mod.${py}(inp["graph"], inp["start"])`,
  fn: { javascript: fn, java: `${cls}.${fn}`, python: py },
});

/** Keyed by "problemId/approachId". */
export const ENTRIES: Readonly<Record<string, Entry>> = {
  "searching/linear-search": search("linearSearch", "LinearSearch", "linear_search"),
  "searching/binary-search": search("binarySearch", "BinarySearch", "binary_search"),
  "sorting/bubble-sort": sort("bubbleSort", "BubbleSort", "bubble_sort"),
  "sorting/selection-sort": sort("selectionSort", "SelectionSort", "selection_sort"),
  "sorting/insertion-sort": sort("insertionSort", "InsertionSort", "insertion_sort"),
  "sorting/merge-sort": sort("mergeSort", "MergeSort", "merge_sort"),
  "sorting/quick-sort": sort("quickSort", "QuickSort", "quick_sort"),
  "two-sum/brute-force": pair("twoSum", "TwoSum", "two_sum"),
  "two-sum/hash-map": pair("twoSum", "TwoSum", "two_sum"),
  "pair-sum/brute-force": pair("twoSum", "TwoSum", "two_sum"),
  "pair-sum/two-pointers": pair("pairSum", "PairSum", "pair_sum"),
  "max-window/brute-force": window_,
  "max-window/sliding-window": window_,
  "range-sum/brute-force": range,
  "range-sum/prefix-sum": range,
  "contains-duplicate/brute-force": dup,
  "contains-duplicate/hash-set": dup,
  "palindrome/reverse": pal,
  "palindrome/two-pointers": pal,
  "array-ops/insert": simple("insertAt", "InsertAt", "insert_at", ["arr", "index", "value"], { javaArgs: [jlist("arr"), "i.index", "i.value"], copy: true }),
  "array-ops/delete": simple("deleteAt", "DeleteAt", "delete_at", ["arr", "index"], { javaArgs: [jlist("arr"), "i.index"], copy: true }),
  "array-ops/reverse": simple("reverse", "Reverse", "reverse", ["arr"], { javaArgs: [ints("arr")], copy: true }),
  "linked-list/search": list("search", "ListSearch", "search", ["value"], false),
  "linked-list/insert": list("insertAt", "ListInsert", "insert_at", ["index", "value"], true),
  "linked-list/delete": list("deleteValue", "ListDelete", "delete_value", ["value"], true),
  "linked-list/reverse": list("reverse", "ListReverse", "reverse", [], true),
  "stack/array-stack": simple("runStack", "RunStack", "run_stack", ["ops", "vals"], { javaArgs: [strs("ops"), ints("vals")] }),
  "queue/queue": simple("runQueue", "RunQueue", "run_queue", ["ops", "vals"], { javaArgs: [strs("ops"), ints("vals")] }),
  "valid-parentheses/stack": simple("isValid", "ValidParentheses", "is_valid", ["s"]),
  "hash-map/separate-chaining": {
    js: `(m, i, H) => H.buckets(H.call(m, "countWords", i.words, i.size))`,
    java: `(m, i, H) => H.buckets(H.jcall(m, "CountWords", "countWords", H.strs(i.words), i.size))`,
    py: `[[[e.key, e.count] for e in ch] for ch in mod.count_words(inp["words"], inp["size"])]`,
    fn: { javascript: "countWords", java: "CountWords.countWords", python: "count_words" },
  },
  "bst/insert": tree("buildTree", "BuildTree", "build_tree", false, "build"),
  "bst/search": tree("search", "BstSearch", "search", true, "plain"),
  "bst/inorder": tree("inorder", "Inorder", "inorder", false, "plain"),
  "bst/delete": tree("deleteNode", "DeleteNode", "delete_node", true, "pre"),
  "heap/insert": simple("buildHeap", "BuildHeap", "build_heap", ["values"], { javaArgs: [ints("values")] }),
  "heap/extract": {
    ...simple("extractAll", "ExtractAll", "extract_all", ["heap"], { javaArgs: [jlist("heap")] }),
    prepare: (input) => ({ ...(input as { values: number[] }), heap: buildMinHeap((input as { values: number[] }).values) }),
    js: `(m, i, H) => H.call(m, "extractAll", [...i.heap])`,
  },
  "graph-traversal/bfs": graph("bfs", "Bfs", "bfs"),
  "graph-traversal/dfs": graph("dfs", "Dfs", "dfs"),
  "trie/insert": {
    js: `(m, i, H) => H.collectTrie(H.call(m, "insertAll", i.words))`,
    java: `(m, i, H) => H.collectTrie(H.jcall(m, "InsertAll", "insertAll", H.strs(i.words)))`,
    py: `collect(mod.insert_all(inp["words"]))`,
    pyPrelude: PY_TRIE,
    fn: { javascript: "insertAll", java: "InsertAll.insertAll", python: "insert_all" },
  },
  "trie/search": {
    js: `(m, i, H) => H.call(m, "search", H.buildTrie(m, i.words), i.query)`,
    java: `(m, i, H) => H.jcall(m, "TrieSearch", "search", H.buildTrie(m, i.words), i.query)`,
    py: `mod.search(build(inp["words"]), inp["query"])`,
    pyPrelude: PY_TRIE,
    fn: { javascript: "search", java: "TrieSearch.search", python: "search" },
  },
  "factorial/iterative": nfn("factorial", "Factorial", "factorial"),
  "factorial/recursive": nfn("factorial", "Factorial", "factorial"),
  "fibonacci/recursion": nfn("fib", "Fib", "fib"),
  "fibonacci/memoization": nfn("fibMemo", "FibMemo", "fib_memo"),
  "fibonacci/tabulation": nfn("fib", "Fib", "fib"),
  "fibonacci/space-optimized": nfn("fib", "Fib", "fib"),
  "coin-change/greedy": coins,
  "coin-change/dynamic-programming": coins,
  "subsets/backtracking": simple("subsets", "Subsets", "subsets", ["nums"], { javaArgs: [ints("nums")] }),
};

export const entryKey = (problemId: string, approachId: string) => `${problemId}/${approachId}`;

/** The approach whose answers count as correct for a problem (greedy coin change can be wrong). */
export const REFERENCE: Readonly<Record<string, string>> = { "coin-change": "dynamic-programming" };

/** Compare two plain results, ignoring order where the entry says order doesn't matter. */
export function sameResult(a: unknown, b: unknown, unordered = false): boolean {
  const norm = (x: unknown) => (unordered && Array.isArray(x) ? [...x].sort() : x);
  return JSON.stringify(norm(a)) === JSON.stringify(norm(b));
}
