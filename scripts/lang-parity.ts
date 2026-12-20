/**
 * Language parity check.
 *
 * Runs the REAL JavaScript, Python and Java source files shown in the app on
 * many inputs and checks that:
 *   1. every language returns the same result as the TypeScript trace engine;
 *   2. (Python) the sequence of marked lines that actually execute, captured with
 *      sys.settrace, is identical to the trace's sequence of step ids.
 *
 * Usage: npm run parity      (needs node, python3, javac/java on PATH)
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, basename } from "node:path";
import { parseSource } from "../src/engine/source";
import { traceBinarySearch } from "../src/algorithms/binary-search/trace";
import { randomSearchInput, type SearchInput } from "../src/algorithms/problems/searching";
import type { Trace } from "../src/engine/types";

interface Case { arr: number[]; target: number }

interface ParityTarget {
  name: string;
  dir: string;
  files: { javascript: string; python: string; java: string };
  entry: { javascript: string; python: string; java: string };
  cases: () => Case[];
  trace: (c: Case) => Trace;
}

const root = resolve(import.meta.dirname, "..");

function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

const TARGETS: ParityTarget[] = [
  {
    name: "Binary Search",
    dir: "src/algorithms/binary-search/code",
    files: { javascript: "binarySearch.js", python: "binary_search.py", java: "BinarySearch.java" },
    entry: { javascript: "binarySearch", python: "binary_search", java: "BinarySearch.binarySearch" },
    cases: () => {
      const r = seeded(7);
      const out: Case[] = [{ arr: [5], target: 5 }, { arr: [5], target: 1 }, { arr: [1, 1, 1, 1], target: 1 }];
      for (let i = 0; i < 120; i++) {
        const c = randomSearchInput(1 + Math.floor(r() * 16), r);
        out.push({ arr: [...c.arr], target: c.target });
      }
      return out;
    },
    trace: (c) => traceBinarySearch(c as SearchInput),
  },
];

const PY_HARNESS = `
import json, sys, importlib.util
path, fn_name, line_steps = sys.argv[1], sys.argv[2], json.loads(sys.argv[3])
spec = importlib.util.spec_from_file_location("algo", path)
mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
fn = getattr(mod, fn_name)
code = fn.__code__
out = []
for case in json.loads(sys.stdin.read()):
    seq = []
    def tracer(frame, event, arg):
        if frame.f_code is not code: return None
        if event in ("call", "line"):
            for s in line_steps.get(str(frame.f_lineno), []): seq.append(s)
        return tracer
    sys.settrace(tracer)
    try:
        res = fn(case["arr"], case["target"])
    finally:
        sys.settrace(None)
    out.append({"result": res, "steps": seq})
print(json.dumps(out))
`;

function javaHarness(cls: string, method: string): string {
  return `
import java.util.*;
public class ParityHarness {
  public static void main(String[] a) {
    Scanner sc = new Scanner(System.in);
    int cases = sc.nextInt();
    StringBuilder sb = new StringBuilder();
    for (int c = 0; c < cases; c++) {
      int n = sc.nextInt(); int target = sc.nextInt();
      int[] arr = new int[n];
      for (int i = 0; i < n; i++) arr[i] = sc.nextInt();
      sb.append(${cls}.${method}(arr, target)).append('\\n');
    }
    System.out.print(sb);
  }
}`;
}

let failures = 0;
const fail = (msg: string) => {
  failures++;
  console.error("  ✗ " + msg);
};

for (const t of TARGETS) {
  console.log(`\n${t.name}`);
  const cases = t.cases();
  const traces = cases.map(t.trace);
  const expected = traces.map((tr) => tr.result);
  const dir = join(root, t.dir);

  // JavaScript: evaluate the exact file shown in the app.
  const jsSrc = readFileSync(join(dir, t.files.javascript), "utf8");
  const jsFn = new Function(`${jsSrc}\nreturn ${t.entry.javascript};`)() as (arr: number[], target: number) => number;
  const jsOut = cases.map((c) => jsFn([...c.arr], c.target));
  jsOut.forEach((v, i) => v !== expected[i] && fail(`JavaScript case ${i}: got ${v}, expected ${expected[i]}`));
  console.log(`  JavaScript  results ${jsOut.every((v, i) => v === expected[i]) ? "✓" : "✗"}  (${cases.length} cases)`);

  // Python: results + executed-line sequence.
  const pyPath = join(dir, t.files.python);
  const pySrc = parseSource(readFileSync(pyPath, "utf8"));
  const pyRaw = execFileSync("python3", ["-I", "-c", PY_HARNESS, pyPath, t.entry.python, JSON.stringify(pySrc.stepsOn)], {
    input: JSON.stringify(cases),
    encoding: "utf8",
  });
  const pyOut = JSON.parse(pyRaw) as { result: number; steps: string[] }[];
  let pyStepsOk = true;
  pyOut.forEach((o, i) => {
    if (o.result !== expected[i]) fail(`Python case ${i}: got ${o.result}, expected ${expected[i]}`);
    const want = traces[i]!.events.map((e) => e.stepId);
    if (JSON.stringify(o.steps) !== JSON.stringify(want)) {
      pyStepsOk = false;
      fail(`Python case ${i}: executed steps differ\n      python: ${o.steps.join(" ")}\n      trace:  ${want.join(" ")}`);
    }
  });
  console.log(`  Python      results ${pyOut.every((o, i) => o.result === expected[i]) ? "✓" : "✗"}  line sequence ${pyStepsOk ? "✓" : "✗"}`);

  // Java: compile the exact file shown in the app next to a small harness.
  const tmp = mkdtempSync(join(tmpdir(), "parity-"));
  copyFileSync(join(dir, t.files.java), join(tmp, basename(t.files.java)));
  const [cls, method] = t.entry.java.split(".") as [string, string];
  writeFileSync(join(tmp, "ParityHarness.java"), javaHarness(cls, method));
  execFileSync("javac", ["-d", tmp, join(tmp, basename(t.files.java)), join(tmp, "ParityHarness.java")], { stdio: "pipe" });
  const javaInput = [cases.length, ...cases.map((c) => [c.arr.length, c.target, ...c.arr].join(" "))].join("\n");
  const javaOut = execFileSync("java", ["-cp", tmp, "ParityHarness"], { input: javaInput, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] })
    .trim()
    .split("\n")
    .map(Number);
  javaOut.forEach((v, i) => v !== expected[i] && fail(`Java case ${i}: got ${v}, expected ${expected[i]}`));
  console.log(`  Java        results ${javaOut.every((v, i) => v === expected[i]) ? "✓" : "✗"}`);
}

if (failures) {
  console.error(`\n${failures} parity failure(s).`);
  process.exit(1);
}
console.log("\nAll languages agree with the trace engine.");
