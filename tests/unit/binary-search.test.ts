import { describe, expect, it } from "vitest";
import { binarySearch } from "../../src/algorithms/binary-search";
import { randomSearchInput, searchInputSchema, type SearchInput } from "../../src/algorithms/problems/searching";
import { LANGUAGES } from "../../src/engine/types";

/** Small deterministic PRNG so failures are reproducible. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const inputs: SearchInput[] = [];
const rand = mulberry32(42);
for (let i = 0; i < 300; i++) inputs.push(randomSearchInput(1 + Math.floor(rand() * 16), rand));
inputs.push({ arr: [5], target: 5 }, { arr: [5], target: 1 }, { arr: [5], target: 9 }, { arr: [1, 1, 1, 1], target: 1 }, { arr: [-9, -3, 0, 4], target: -9 });

describe("binary search trace", () => {
  it("returns a correct result for every input", () => {
    for (const input of inputs) {
      const { result } = binarySearch.run(input);
      if (input.arr.includes(input.target)) expect(input.arr[result as number]).toBe(input.target);
      else expect(result).toBe(-1);
    }
  });

  it("every marked step has a definition and a line in all three languages", () => {
    const ids = Object.keys(binarySearch.steps).sort();
    for (const { id } of LANGUAGES) expect(Object.keys(binarySearch.sources[id].lineOf).sort()).toEqual(ids);
  });

  it("generates an explanation for every event in every language, with no missing values", () => {
    for (const input of inputs.slice(0, 80)) {
      const trace = binarySearch.run(input);
      for (const e of trace.events) {
        const def = binarySearch.steps[e.stepId];
        expect(def, e.stepId).toBeDefined();
        for (const { id } of LANGUAGES) {
          const text = def!.explain(e, { lang: id, input, events: trace.events });
          expect(text).not.toMatch(/undefined|NaN|\[object/);
          expect(text.length).toBeGreaterThan(10);
        }
      }
    }
  });

  it("follows the real control flow: every compute-mid is followed by check-found", () => {
    const t = binarySearch.run({ arr: [2, 5, 8, 12, 16, 23, 38, 56, 72, 91], target: 23 });
    const ids = t.events.map((e) => e.stepId);
    expect(ids.slice(0, 4)).toEqual(["enter", "init-left", "init-right", "loop-check"]);
    ids.forEach((id, i) => { if (id === "compute-mid") expect(ids[i + 1]).toBe("check-found"); });
    expect(ids.at(-1)).toBe("return-found");
    expect(t.result).toBe(5);
    const mids = t.events.filter((e) => e.stepId === "compute-mid").map((e) => e.vars.mid!.value);
    expect(mids).toEqual([4, 7, 5]);
  });

  it("marks mid as out of block scope at the loop check", () => {
    const t = binarySearch.run({ arr: [1, 3, 5, 7, 9], target: 9 });
    const secondCheck = t.events.filter((e) => e.stepId === "loop-check")[1]!;
    expect(secondCheck.vars.mid?.blockEnded).toBe(true);
  });

  it("precondition and fix", () => {
    expect(binarySearch.precondition!({ arr: [3, 1], target: 1 })).toMatch(/sorted/);
    expect(binarySearch.fix!.apply({ arr: [3, 1, 2], target: 1 }).arr).toEqual([1, 2, 3]);
  });
});

describe("search input schema", () => {
  it("parses and validates", () => {
    expect(searchInputSchema.parse({ arr: "1, 2 3", target: "2" })).toEqual({ ok: true, input: { arr: [1, 2, 3], target: 2 } });
    const bad = searchInputSchema.parse({ arr: "1, x", target: "" });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(Object.keys(bad.errors).sort()).toEqual(["arr", "target"]);
    expect(searchInputSchema.parse({ arr: Array(17).fill(1).join(","), target: "1" }).ok).toBe(false);
  });
});
