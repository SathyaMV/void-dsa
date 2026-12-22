/** Turning runs of the learner's code into trace events. */
import { describe, expect, it } from "vitest";
import { executeSync } from "../../src/runtime/exec";
import { toTrace } from "../../src/runtime/toTrace";
import { explainUserEvent, userSource } from "../../src/runtime/userApproach";

const JS = `function binarySearch(arr, target) {
  let lo = 0;
  let hi = arr.length - 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (arr[mid] === target) {
      return mid;
    }
    if (arr[mid] < target) {
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return -1;
}`;

const run = (code: string, lang: "javascript" | "java", entryId = "searching/binary-search", input: unknown = { arr: [1, 3, 5, 7, 9], target: 7 }) => {
  const res = executeSync({ lang, code, entryId, input, trace: true });
  return { res, trace: toTrace(res, code, lang) };
};

describe("user code traces", () => {
  it("each line event shows the state after that line ran", () => {
    const { trace } = run(JS, "javascript");
    const first = trace.events[0]!;
    expect(first.stepId).toBe("L2");
    expect(first.vars.lo?.value).toBe(0); // let lo = 0 has run
    const mid = trace.events.find((e) => e.stepId === "L5")!;
    expect(mid.vars.mid?.value).toBe(2);
    expect(mid.changed.map((c) => c.name)).toContain("mid");
  });

  it("conditions carry their result", () => {
    const { trace } = run(JS, "javascript");
    const loop = trace.events.find((e) => e.stepId === "L4")!;
    expect(loop.ops).toContainEqual({ type: "check", text: "lo <= hi", result: true });
    const ifs = trace.events.filter((e) => e.stepId === "L6").map((e) => e.ops[0]);
    expect(ifs).toEqual([
      { type: "check", text: "arr[mid] === target", result: false },
      { type: "check", text: "arr[mid] === target", result: true },
    ]);
  });

  it("returns end the trace with the value", () => {
    const { trace } = run(JS, "javascript");
    expect(trace.events.at(-1)!.ops).toContainEqual({ type: "return", value: 3 });
    expect(trace.result).toBe(3);
  });

  it("auto-visualizes arrays with pointers and the active range", () => {
    const { trace } = run(JS, "javascript");
    const e = trace.events.find((x) => x.stepId === "L5")!;
    const arr = e.viz.structures.find((s) => s.id === "arr");
    expect(arr?.kind).toBe("array");
    if (arr?.kind !== "array") return;
    expect(arr.pointers.map((p) => p.name).sort()).toEqual(["hi", "lo", "mid"]);
    expect(arr.range).toEqual([0, 4]);
  });

  it("recursive calls get a finish step with the result", () => {
    const code = `public class Factorial {
    public static int factorial(int n) {
        if (n <= 1) {
            return 1;
        }
        int rest = factorial(n - 1);
        return n * rest;
    }
}`;
    const { trace } = run(code, "java", "factorial/recursive", { n: 3 });
    const finishes = trace.events.filter((e) => (e as { finish?: boolean }).finish);
    expect(finishes.length).toBe(2);
    expect(finishes[0]!.vars.rest?.value).toBe(1);
    expect(Math.max(...trace.events.map((e) => e.callStack.length))).toBe(3);
    expect(trace.result).toBe(6);
  });

  it("linked lists and trees are recognised", () => {
    const list = `class ListNode {
  constructor(val) { this.val = val; this.next = null; }
}
function reverse(head) {
  let prev = null;
  let curr = head;
  while (curr !== null) {
    const next = curr.next;
    curr.next = prev;
    prev = curr;
    curr = next;
  }
  return prev;
}`;
    const { trace } = run(list, "javascript", "linked-list/reverse", { values: [1, 2, 3], value: 1, index: 0 });
    const s = trace.events[3]!.viz.structures.find((x) => x.kind === "linkedList");
    expect(s?.kind).toBe("linkedList");
    if (s?.kind === "linkedList") {
      expect(s.nodes.length).toBe(3);
      expect(s.pointers.map((p) => p.name)).toEqual(expect.arrayContaining(["prev", "curr", "head"]));
    }
  });

  it("explanations describe the line", () => {
    const { trace } = run(JS, "javascript");
    const src = userSource(JS, "javascript");
    const lines = src.code.split("\n");
    const e = trace.events.find((x) => x.stepId === "L5")!;
    expect(explainUserEvent(e, lines[4]!, "javascript", trace.events)).toBe("Computes `Math.floor((lo + hi) / 2)` and stores the result in `mid`.");
    const w = trace.events.find((x) => x.stepId === "L4")!;
    expect(explainUserEvent(w, lines[3]!, "javascript", trace.events)).toContain("is true, so the loop body runs");
  });
});
