import { describe, expect, it } from "vitest";
import { PROBLEMS } from "../../src/algorithms/catalog";
import { seeded } from "../../src/algorithms/kit";
import { MAX_EVENTS } from "../../src/engine/recorder";
import { formatVar } from "../../src/engine/format";
import { LANGUAGES } from "../../src/engine/types";

/**
 * Generic checks for EVERY approach in the catalog:
 *  - each marked step has a definition, and a line in all three languages;
 *  - traces run on the default input and on reproducible random inputs;
 *  - every event's explanation renders in every language with no missing values;
 *  - pointers in the visualization agree with the index variables they show.
 */
for (const problem of PROBLEMS) {
  describe(`${problem.title}`, () => {
    const rand = seeded(99);
    const [lo, hi] = problem.input.sizeRange;
    const inputs = [problem.defaultInput, ...Array.from({ length: 12 }, () => problem.input.random(lo + Math.floor(rand() * (hi - lo + 1)), rand))];

    it("default input round-trips through the input parser", () => {
      const res = problem.input.parse(problem.input.toRaw(problem.defaultInput));
      expect(res.ok).toBe(true);
    });

    for (const approach of problem.approaches) {
      describe(approach.label, () => {
        it("every step has a definition and a line in JavaScript, Java and Python", () => {
          const ids = Object.keys(approach.steps).sort();
          for (const { id } of LANGUAGES) expect(Object.keys(approach.sources[id].lineOf).sort(), id).toEqual(ids);
        });

        it("runs and explains every step in every language", () => {
          for (const input of inputs) {
            if (approach.precondition?.(input)) continue;
            const trace = approach.run(input);
            expect(trace.events.length).toBeGreaterThan(0);
            expect(trace.events.length).toBeLessThan(MAX_EVENTS);
            for (const e of trace.events) {
              const def = approach.steps[e.stepId];
              expect(def, e.stepId).toBeDefined();
              for (const { id: lang } of LANGUAGES) {
                const text = def!.explain(e, { lang, input, events: trace.events });
                expect(text, `${e.stepId} (${lang})`).not.toMatch(/undefined|NaN|\[object/);
                expect(text.trim().length).toBeGreaterThan(1);
                for (const v of Object.values(e.vars)) expect(formatVar(v, lang)).not.toMatch(/undefined|\[object/);
              }
              // Array pointers must sit where the matching variable says, when that variable is shown.
              for (const s of e.viz.structures) {
                if (s.kind !== "array") continue;
                for (const p of s.pointers) {
                  const v = e.vars[p.name];
                  if (!v || typeof v.value !== "number" || v.blockEnded || v.absentIn) continue;
                  // A pointer either marks an index (i, left, mid) or the element a for-each variable holds (x, c).
                  const ok = p.index === v.value || s.values[p.index] === v.value;
                  expect(ok, `${e.stepId} pointer ${p.name} at ${p.index}, variable = ${v.value}`).toBe(true);
                }
              }
            }
          }
        });

        it("its precondition fix produces a runnable input", () => {
          if (!approach.fix) return;
          for (const input of inputs) {
            if (!approach.precondition?.(input)) continue;
            const fixed = approach.fix.apply(input);
            expect(approach.precondition?.(fixed)).toBeNull();
            expect(() => approach.run(fixed)).not.toThrow();
          }
        });
      });
    }
  });
}
