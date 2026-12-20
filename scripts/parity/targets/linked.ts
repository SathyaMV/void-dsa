import { traceListDelete } from "../../../src/algorithms/ll-delete/trace";
import { traceListInsert } from "../../../src/algorithms/ll-insert/trace";
import { traceListReverse } from "../../../src/algorithms/ll-reverse/trace";
import { traceListSearch } from "../../../src/algorithms/ll-search/trace";
import { linkedSchema, type ListInput2 } from "../../../src/algorithms/problems/linked";
import type { ParityTarget } from "../types";
import { makeCases } from "./util";

const cases = makeCases<ListInput2>(linkedSchema, [
  { values: [7], value: 7, index: 0 },
  { values: [7], value: 3, index: 1 },
  { values: [1, 2, 3], value: 3, index: 3 },
  { values: [1, 2, 3], value: 1, index: 1 },
  { values: [5, 5, 5], value: 5, index: 2 },
]);

const jsBuild = (m: any, vs: readonly number[]) => {
  let head = null;
  for (let k = vs.length - 1; k >= 0; k--) head = new m.ListNode(vs[k], head);
  return head;
};
const jsFlat = (n: any) => {
  const out: number[] = [];
  for (; n; n = n.next) out.push(n.val);
  return out;
};
const pyPrelude = `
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
const javaHelpers = `
  static ListNode build(int[] vs) {
    ListNode head = null;
    for (int k = vs.length - 1; k >= 0; k--) { ListNode n = new ListNode(vs[k]); n.next = head; head = n; }
    return head;
  }
  static List<Integer> flat(ListNode n) {
    List<Integer> out = new ArrayList<>();
    for (; n != null; n = n.next) out.add(n.val);
    return out;
  }
`;
const V = `J.ints(J.get(in, "values"))`;

export const linkedTargets: ParityTarget<ListInput2>[] = [
  {
    name: "Linked List · Search", dir: "src/algorithms/ll-search/code", files: { javascript: "search.js", python: "search.py", java: "ListSearch.java" }, cases, trace: traceListSearch,
    js: { exports: ["ListNode", "search"], call: (m, i) => m.search(jsBuild(m, i.values), i.value) },
    py: { call: `mod.search(build(inp["values"]), inp["value"])`, prelude: pyPrelude }, java: { call: `ListSearch.search(build(${V}), J.i(J.get(in, "value")))`, helpers: javaHelpers },
  },
  {
    name: "Linked List · Insert", dir: "src/algorithms/ll-insert/code", files: { javascript: "insertAt.js", python: "insert_at.py", java: "ListInsert.java" }, cases, trace: traceListInsert,
    js: { exports: ["ListNode", "insertAt"], call: (m, i) => jsFlat(m.insertAt(jsBuild(m, i.values), i.index, i.value)) },
    py: { call: `flat(mod.insert_at(build(inp["values"]), inp["index"], inp["value"]))`, prelude: pyPrelude }, java: { call: `flat(ListInsert.insertAt(build(${V}), J.i(J.get(in, "index")), J.i(J.get(in, "value"))))`, helpers: javaHelpers },
  },
  {
    name: "Linked List · Delete", dir: "src/algorithms/ll-delete/code", files: { javascript: "deleteValue.js", python: "delete_value.py", java: "ListDelete.java" }, cases, trace: traceListDelete,
    js: { exports: ["ListNode", "deleteValue"], call: (m, i) => jsFlat(m.deleteValue(jsBuild(m, i.values), i.value)) },
    py: { call: `flat(mod.delete_value(build(inp["values"]), inp["value"]))`, prelude: pyPrelude }, java: { call: `flat(ListDelete.deleteValue(build(${V}), J.i(J.get(in, "value"))))`, helpers: javaHelpers },
  },
  {
    name: "Linked List · Reverse", dir: "src/algorithms/ll-reverse/code", files: { javascript: "reverse.js", python: "reverse.py", java: "ListReverse.java" }, cases, trace: traceListReverse,
    js: { exports: ["ListNode", "reverse"], call: (m, i) => jsFlat(m.reverse(jsBuild(m, i.values))) },
    py: { call: `flat(mod.reverse(build(inp["values"])))`, prelude: pyPrelude }, java: { call: `flat(ListReverse.reverse(build(${V})))`, helpers: javaHelpers },
  },
];
