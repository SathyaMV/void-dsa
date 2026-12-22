/**
 * Every original JavaScript and Java source, run through the runtimes that power
 * code editing, must give the same results as the trace engine.
 */
import { describe, expect, it } from "vitest";
import { PROBLEMS } from "../../src/algorithms/catalog";
import { ENTRIES, entryKey, sameResult } from "../../src/runtime/entries";
import { executeSync } from "../../src/runtime/exec";
import { casesFor } from "./runtime-cases";

const LANGS = ["javascript", "java"] as const;

describe("original sources run in the user-code runtimes", () => {
  for (const p of PROBLEMS)
    for (const a of p.approaches)
      for (const lang of LANGS)
        it(`${p.id}/${a.id} [${lang}]`, () => {
          const key = entryKey(p.id, a.id);
          const entry = ENTRIES[key];
          expect(entry, `entry for ${key}`).toBeDefined();
          for (const inp of casesFor(p, a)) {
            const expected = a.run(inp).result;
            const prepared = entry!.prepare ? entry!.prepare(inp) : inp;
            const r = executeSync({ lang, code: a.sources[lang].code, entryId: key, input: JSON.parse(JSON.stringify(prepared)), trace: true });
            expect(r.error, JSON.stringify(r.error)).toBeUndefined();
            expect(sameResult(r.result, expected, entry!.unordered), `got ${JSON.stringify(r.result)}, expected ${JSON.stringify(expected)} for ${JSON.stringify(inp)}`).toBe(true);
            expect(r.steps.length).toBeGreaterThan(0);
          }
        });
});
