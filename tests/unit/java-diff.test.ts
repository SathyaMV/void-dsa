/**
 * Differential tests: each program in tests/java-diff was run on a real JVM to
 * produce <Name>.expected. VoidDSA's Java runner must print exactly the same.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Entry } from "../../src/runtime/entries";
import { executeSync } from "../../src/runtime/exec";

const dir = join(import.meta.dirname, "../java-diff");

describe("Java runner matches the JVM", () => {
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".java"))) {
    const cls = file.replace(".java", "");
    it(cls, () => {
      const entry: Entry = { js: "", py: "", java: `(m, i, H) => H.jcall(m, ${JSON.stringify(cls)}, "run")`, fn: { javascript: "run", java: `${cls}.run`, python: "run" } };
      const r = executeSync({ lang: "java", code: readFileSync(join(dir, file), "utf8"), entryId: "x", input: {}, trace: false, maxSteps: 5_000_000 }, entry);
      expect(r.error, JSON.stringify(r.error)).toBeUndefined();
      const expected = readFileSync(join(dir, `${cls}.expected`), "utf8");
      const got = r.stdout.split("\n");
      expected.split("\n").forEach((line, i) => expect(got[i], `line ${i + 1}`).toBe(line));
    });
  }
});
