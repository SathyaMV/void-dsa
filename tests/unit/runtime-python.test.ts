/**
 * Every original Python source, run on CPython (Pyodide) with the tracer that
 * powers code editing, must give the same results as the trace engine.
 */
import { loadPyodide } from "pyodide";
import { beforeAll, describe, expect, it } from "vitest";
import { PROBLEMS } from "../../src/algorithms/catalog";
import { ENTRIES, entryKey, sameResult } from "../../src/runtime/entries";
import { runPython } from "../../src/runtime/python/run";
import { casesFor } from "./runtime-cases";

let py: Awaited<ReturnType<typeof loadPyodide>>;
beforeAll(async () => {
  py = await loadPyodide();
}, 60_000);

describe("original Python sources run on Pyodide", () => {
  for (const p of PROBLEMS)
    for (const a of p.approaches)
      it(`${p.id}/${a.id} [python]`, () => {
        const key = entryKey(p.id, a.id);
        const entry = ENTRIES[key]!;
        for (const inp of casesFor(p, a, 6)) {
          const expected = a.run(inp).result;
          const prepared = entry.prepare ? entry.prepare(inp) : inp;
          const r = runPython(py, { lang: "python", code: a.sources.python.code, entryId: key, input: JSON.parse(JSON.stringify(prepared)), trace: true }, entry);
          expect(r.error, JSON.stringify(r.error)).toBeUndefined();
          expect(sameResult(r.result, expected, entry.unordered), `got ${JSON.stringify(r.result)}, expected ${JSON.stringify(expected)}`).toBe(true);
          expect(r.steps.length).toBeGreaterThan(0);
        }
      });

  it("reports errors with lines and hints", () => {
    const entry = ENTRIES["searching/binary-search"]!;
    const run = (code: string) => runPython(py, { lang: "python", code, entryId: "searching/binary-search", input: { arr: [1, 2, 3], target: 2 }, trace: true }, entry);
    const syntax = run("def binary_search(arr, target)\n    return 0\n");
    expect(syntax.error?.kind).toBe("syntax");
    expect(syntax.error?.line).toBe(1);
    const idx = run("def binary_search(arr, target):\n    i = 0\n    while True:\n        if arr[i] == 99:\n            return i\n        i += 1\n");
    expect(idx.error?.name).toBe("IndexError");
    expect(idx.error?.line).toBe(4);
    expect(idx.steps.length).toBeGreaterThan(3);
    const loop = run("def binary_search(arr, target):\n    while True:\n        pass\n");
    expect(loop.error?.kind).toBe("step-limit");
    const missing = run("def search(arr, target):\n    return 0\n");
    expect(missing.error?.kind).toBe("entry");
    const printed = run("def binary_search(arr, target):\n    print('hi', target)\n    return -1\n");
    expect(printed.stdout).toBe("hi 2\n");
    expect(printed.result).toBe(-1);
  });
});
