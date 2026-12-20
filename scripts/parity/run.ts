/**
 * Language parity check.
 *
 * For every approach, runs the REAL JavaScript, Python and Java source files shown
 * in the app on many inputs and checks that:
 *   1. every language returns the same result as the TypeScript trace engine;
 *   2. the sequence of marked lines Python actually executes (sys.settrace) is
 *      identical to the trace's sequence of step ids.
 *
 * Usage: npm run parity [-- name-filter]     (needs node, python3, javac/java)
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { parseSource } from "../../src/engine/source";
import { TARGETS } from "./targets";
import type { ParityTarget } from "./types";

const root = resolve(import.meta.dirname, "../..");
const filter = process.argv[2]?.toLowerCase();

const PY_HARNESS = `
import json, sys, importlib.util
path, starts = sys.argv[1], json.loads(sys.argv[2])
call_src, prelude = sys.argv[3], sys.argv[4]
spec = importlib.util.spec_from_file_location("algo", path)
mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
env = {"mod": mod}
exec(prelude, env)
call = compile(call_src, "<parity>", "eval")
out = []
for inp in json.loads(sys.stdin.read()):
    seq = []
    def tracer(frame, event, arg):
        code = frame.f_code
        if code.co_filename != path or code.co_name.startswith("<"):
            return tracer if event == "call" else None
        if event in ("call", "line"):
            seq.extend(starts.get(str(frame.f_lineno), []))
        return tracer
    env["inp"] = inp
    sys.settrace(tracer)
    try:
        res = eval(call, env)
    finally:
        sys.settrace(None)
    out.append({"result": res, "steps": seq})
print(json.dumps(out))
`;

const javaHarness = (t: ParityTarget) => `
import java.util.*;
${t.java.imports ?? ""}
public class ParityHarness {
${t.java.helpers ?? ""}
  public static void main(String[] args) throws Exception {
    java.io.BufferedReader r = new java.io.BufferedReader(new java.io.InputStreamReader(System.in));
    StringBuilder sb = new StringBuilder();
    String line;
    while ((line = r.readLine()) != null) {
      if (line.isEmpty()) continue;
      Object in = J.parse(line);
      Object res = (${t.java.call});
      sb.append(J.out(res)).append('\\n');
    }
    System.out.print(sb);
  }
}`;

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
let failures = 0;
let checked = 0;
const fail = (msg: string) => {
  failures++;
  if (failures <= 40) console.error("  ✗ " + msg);
};

const javaCompiled = new Map<string, string>();

for (const t of TARGETS as ParityTarget[]) {
  if (filter && !t.name.toLowerCase().includes(filter)) continue;
  const dir = join(root, t.dir);
  const cases = t.cases;
  const traces = cases.map(t.trace);
  const expected = traces.map((tr) => tr.result);
  const marks: string[] = [];

  // JavaScript
  const jsSrc = readFileSync(join(dir, t.files.javascript), "utf8");
  const mod = new Function(`${jsSrc}\nreturn { ${t.js.exports.join(", ")} };`)() as Record<string, unknown>;
  let jsOk = true;
  cases.forEach((c, k) => {
    const got = t.js.call(mod, structuredClone(c));
    if (!same(got, expected[k])) {
      jsOk = false;
      fail(`${t.name} JavaScript case ${k} ${JSON.stringify(c)}: got ${JSON.stringify(got)}, expected ${JSON.stringify(expected[k])}`);
    }
  });
  marks.push(`JS ${jsOk ? "✓" : "✗"}`);

  // Python
  const pyPath = join(dir, t.files.python);
  const py = parseSource(readFileSync(pyPath, "utf8"));
  const pyRaw = execFileSync("python3", ["-I", "-c", PY_HARNESS, pyPath, JSON.stringify(py.startsOn), t.py.call, t.py.prelude ?? ""], {
    input: JSON.stringify(cases),
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  const pyOut = JSON.parse(pyRaw) as { result: unknown; steps: string[] }[];
  let pyOk = true;
  let seqOk = true;
  pyOut.forEach((o, k) => {
    if (!same(o.result, expected[k])) {
      pyOk = false;
      fail(`${t.name} Python case ${k} ${JSON.stringify(cases[k])}: got ${JSON.stringify(o.result)}, expected ${JSON.stringify(expected[k])}`);
    }
    if (t.pySteps !== false) {
      const want = traces[k]!.events.map((e) => e.stepId);
      if (!same(o.steps, want)) {
        seqOk = false;
        let d = 0;
        while (d < want.length && o.steps[d] === want[d]) d++;
        fail(`${t.name} Python case ${k} ${JSON.stringify(cases[k])}: line sequence differs at step ${d + 1}\n      python: …${o.steps.slice(Math.max(0, d - 3), d + 4).join(" ")}\n      trace:  …${want.slice(Math.max(0, d - 3), d + 4).join(" ")}`);
      }
    }
  });
  marks.push(`Python ${pyOk ? "✓" : "✗"}`, `Python lines ${t.pySteps === false ? "–" : seqOk ? "✓" : "✗"}`);

  // Java
  const tmp = mkdtempSync(join(tmpdir(), "parity-"));
  copyFileSync(join(root, "scripts/parity/J.java"), join(tmp, "J.java"));
  copyFileSync(join(dir, t.files.java), join(tmp, basename(t.files.java)));
  writeFileSync(join(tmp, "ParityHarness.java"), javaHarness(t));
  try {
    execFileSync("javac", ["-nowarn", "-d", tmp, join(tmp, "J.java"), join(tmp, basename(t.files.java)), join(tmp, "ParityHarness.java")], { stdio: "pipe" });
  } catch (err) {
    fail(`${t.name} Java compile error:\n${String((err as { stderr?: Buffer }).stderr ?? err)}`);
    console.log(`${t.name.padEnd(34)} ${marks.join("  ")}  Java ✗`);
    continue;
  }
  javaCompiled.set(t.name, tmp);
  const javaOut = execFileSync("java", ["-cp", tmp, "ParityHarness"], {
    input: cases.map((c) => JSON.stringify(c)).join("\n") + "\n",
    encoding: "utf8",
    stdio: ["pipe", "pipe", "pipe"],
    maxBuffer: 64 * 1024 * 1024,
  })
    .trim()
    .split("\n")
    .map((l) => JSON.parse(l) as unknown);
  let javaOk = true;
  javaOut.forEach((v, k) => {
    if (!same(v, expected[k])) {
      javaOk = false;
      fail(`${t.name} Java case ${k} ${JSON.stringify(cases[k])}: got ${JSON.stringify(v)}, expected ${JSON.stringify(expected[k])}`);
    }
  });
  marks.push(`Java ${javaOk ? "✓" : "✗"}`);
  checked += cases.length;
  console.log(`${t.name.padEnd(34)} ${marks.join("  ")}   (${cases.length} cases)`);
}

if (failures) {
  console.error(`\n${failures} parity failure(s).`);
  process.exit(1);
}
console.log(`\nAll languages agree with the trace engine (${checked} cases).`);
