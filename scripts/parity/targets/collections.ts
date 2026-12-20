import { traceHashBuckets } from "../../../src/algorithms/hash-buckets/trace";
import { bracketSchema, queueOpsSchema, stackOpsSchema, wordsSchema, type BracketInput, type OpsInput, type WordsInput } from "../../../src/algorithms/problems/collections";
import { traceQueueOps } from "../../../src/algorithms/queue-ops/trace";
import { traceStackOps } from "../../../src/algorithms/stack-ops/trace";
import { traceValidParens } from "../../../src/algorithms/valid-parens/trace";
import type { ParityTarget } from "../types";
import { makeCases } from "./util";

const stackCases = makeCases<OpsInput>(stackOpsSchema, [{ ops: ["push"], vals: [1] }, { ops: ["push", "pop"], vals: [4, 0] }, { ops: ["push", "push", "peek", "pop", "pop"], vals: [1, 2, 0, 0, 0] }]);
const queueCases = makeCases<OpsInput>(queueOpsSchema, [{ ops: ["enqueue"], vals: [1] }, { ops: ["enqueue", "enqueue", "front", "dequeue", "dequeue"], vals: [1, 2, 0, 0, 0] }]);
const bracketCases = makeCases<BracketInput>(bracketSchema, [{ s: "(" }, { s: ")" }, { s: "()" }, { s: "([)]" }, { s: "{[]}" }, { s: "((" }, { s: "]" }]);
const wordCases = makeCases<WordsInput>(wordsSchema, [{ words: ["a"], size: 2 }, { words: ["cat", "dog", "cat", "bird", "dog", "cat"], size: 5 }, { words: ["ab", "ba", "ab"], size: 2 }]);

export const collectionTargets: ParityTarget<any>[] = [
  {
    name: "Stack · Operations", dir: "src/algorithms/stack-ops/code", files: { javascript: "runStack.js", python: "run_stack.py", java: "RunStack.java" }, cases: stackCases, trace: traceStackOps,
    js: { exports: ["runStack"], call: (m, i: OpsInput) => m.runStack(i.ops, i.vals) }, py: { call: `mod.run_stack(inp["ops"], inp["vals"])` }, java: { call: `RunStack.runStack(J.strs(J.get(in, "ops")), J.ints(J.get(in, "vals")))` },
  },
  {
    name: "Queue · Operations", dir: "src/algorithms/queue-ops/code", files: { javascript: "runQueue.js", python: "run_queue.py", java: "RunQueue.java" }, cases: queueCases, trace: traceQueueOps,
    js: { exports: ["runQueue"], call: (m, i: OpsInput) => m.runQueue(i.ops, i.vals) }, py: { call: `mod.run_queue(inp["ops"], inp["vals"])` }, java: { call: `RunQueue.runQueue(J.strs(J.get(in, "ops")), J.ints(J.get(in, "vals")))` },
  },
  {
    name: "Valid Parentheses · Stack", dir: "src/algorithms/valid-parens/code", files: { javascript: "isValid.js", python: "is_valid.py", java: "ValidParentheses.java" }, cases: bracketCases, trace: traceValidParens,
    js: { exports: ["isValid"], call: (m, i: BracketInput) => m.isValid(i.s) }, py: { call: `mod.is_valid(inp["s"])` }, java: { call: `ValidParentheses.isValid(J.s(J.get(in, "s")))` },
  },
  {
    name: "Hash Map · Separate Chaining", dir: "src/algorithms/hash-buckets/code", files: { javascript: "countWords.js", python: "count_words.py", java: "CountWords.java" }, cases: wordCases, trace: traceHashBuckets,
    js: { exports: ["countWords"], call: (m, i: WordsInput) => m.countWords(i.words, i.size).map((ch: { key: string; count: number }[]) => ch.map((e) => [e.key, e.count])) },
    py: { call: `[[[e.key, e.count] for e in ch] for ch in mod.count_words(inp["words"], inp["size"])]` },
    java: {
      call: `flat(CountWords.countWords(J.strs(J.get(in, "words")), J.i(J.get(in, "size"))))`,
      helpers: `
  static List<Object> flat(List<List<Entry>> buckets) {
    List<Object> out = new ArrayList<>();
    for (List<Entry> ch : buckets) { List<Object> c = new ArrayList<>(); for (Entry e : ch) c.add(Arrays.asList(e.key, e.count)); out.add(c); }
    return out;
  }`,
    },
  },
];
