import { describe, expect, it } from "vitest";
import { linearSearch } from "../../src/algorithms/linear-search";
import { slidingWindow } from "../../src/algorithms/sliding-window";
import { effectiveValue, formatVar } from "../../src/engine/format";
import { languageChanges, prevInFrame } from "../../src/ui/explain/changes";

describe("per-language variable state", () => {
  it("Python keeps a for-loop variable's last value; JS/Java see the exit value", () => {
    const t = linearSearch.run({ arr: [1, 2, 3], target: 9 });
    const exit = t.events.filter((e) => e.stepId === "loop").at(-1)!;
    expect(effectiveValue(exit.vars.i, "javascript")).toBe(3);
    expect(effectiveValue(exit.vars.i, "java")).toBe(3);
    expect(effectiveValue(exit.vars.i, "python")).toBe(2);
  });

  it("the second loop's i is a new variable in JS but the same variable in Python", () => {
    const t = slidingWindow.run({ arr: [1, 2, 3, 4], k: 2 });
    const between = t.events.find((e) => e.stepId === "init-best")!;
    expect(between.vars.i?.blockEnded).toBe(true);
    expect(effectiveValue(between.vars.i, "python")).toBe(1);
  });

  it("formats values the way each language prints them", () => {
    expect(formatVar({ value: [1, 2], kind: "int[]" }, "java")).toBe("{1, 2}");
    expect(formatVar({ value: [1, 2], kind: "int[]" }, "python")).toBe("[1, 2]");
    expect(formatVar({ value: true, kind: "bool" }, "python")).toBe("True");
    expect(formatVar({ value: null, kind: "node" }, "python")).toBe("None");
    expect(formatVar({ value: [3, 1], kind: "set<int>" }, "javascript")).toBe("Set(2) {3, 1}");
    expect(formatVar({ value: { "2": 1 }, kind: "map<int,int>" }, "java")).toBe("{2=1}");
  });

  it("reports changes per language and per frame", () => {
    const t = linearSearch.run({ arr: [4, 5], target: 5 });
    const second = t.events.filter((e) => e.stepId === "loop")[1]!;
    const prev = prevInFrame(t.events, second.index);
    expect(languageChanges(second, prev, "javascript")).toEqual([{ name: "i", from: 0, to: 1 }]);
  });
});
