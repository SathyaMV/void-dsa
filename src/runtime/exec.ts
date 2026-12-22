/**
 * Runs JavaScript or Java synchronously (inside the worker, or directly in tests).
 * Python runs through python/run.ts.
 */
import { ENTRIES, type Entry } from "./entries";
import { EntryError, H, hooks } from "./harness";
import { hintFor, STEP_LIMIT_HINT } from "./hints";
import { instrumentJs, JsSyntaxError } from "./js/instrument";
import { compileJava } from "./java/compile";
import { JavaCompileError } from "./java/lexer";
import { JThrowable, out as javaOut } from "./java/lib";
import { RT, SystemExit } from "./java/rt";
import { snapJava, snapJs, typeOfJava, typeOfJs } from "./snapshot";
import { Tracer } from "./tracer";
import { MAX_STEPS, type RunError, type RunRequest, type RunResult, StepLimitError } from "./types";

export interface ExecResult extends RunResult {
  readonly warnings?: readonly { line: number; message: string }[];
}

const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

/** console.log formatting close to what browsers print. */
function inspect(v: unknown, depth = 0): string {
  if (v === null) return "null";
  if (v === undefined) return "undefined";
  if (typeof v === "string") return depth === 0 ? v : `'${v}'`;
  if (typeof v !== "object") return String(v);
  if (depth > 3) return Array.isArray(v) ? "[Array]" : "[Object]";
  if (Array.isArray(v)) return `[ ${v.map((x) => inspect(x, depth + 1)).join(", ")} ]`.replace("[  ]", "[]");
  if (v instanceof Map) return `Map(${v.size}) { ${[...v].map(([k, x]) => `${inspect(k, depth + 1)} => ${inspect(x, depth + 1)}`).join(", ")} }`;
  if (v instanceof Set) return `Set(${v.size}) { ${[...v].map((x) => inspect(x, depth + 1)).join(", ")} }`;
  const name = (v as object).constructor?.name;
  const body = Object.entries(v as object).map(([k, x]) => `${k}: ${inspect(x, depth + 1)}`).join(", ");
  return `${name && name !== "Object" ? name + " " : ""}{ ${body} }`.replace("{  }", "{}");
}

export function executeSync(req: RunRequest, entryOverride?: Entry): ExecResult {
  const t0 = now();
  const entry = entryOverride ?? ENTRIES[req.entryId];
  let stdout = "";
  javaOut.reset();
  const outLength = () => (req.lang === "java" ? javaOut.text.length : stdout.length);
  const tracer = new Tracer({
    trace: req.trace,
    maxSteps: req.maxSteps ?? MAX_STEPS,
    snapshot: req.lang === "java" ? snapJava : snapJs,
    typeOf: req.lang === "java" ? typeOfJava : (v) => typeOfJs(v),
    outLength,
  });
  const api = tracer.api();
  hooks.begin = () => void tracer.active++;
  hooks.end = () => void tracer.active--;
  let warnings: { line: number; message: string }[] = [];
  const done = (r: Partial<ExecResult>): ExecResult => ({
    ok: false,
    steps: tracer.steps,
    stdout: req.lang === "java" ? javaOut.text : stdout,
    ms: now() - t0,
    ...(warnings.length ? { warnings } : {}),
    ...r,
  });

  if (!entry) return done({ error: { kind: "internal", name: "Error", message: `No harness for ${req.entryId}` } });

  try {
    let m: Record<string, unknown>;
    if (req.lang === "javascript") {
      const { code, exports } = instrumentJs(req.code);
      const consoleShim = {
        log: (...a: unknown[]) => {
          if (stdout.length < 100_000) stdout += a.map((x) => inspect(x)).join(" ") + "\n";
        },
      };
      Object.assign(consoleShim, { info: consoleShim.log, warn: consoleShim.log, error: consoleShim.log, debug: consoleShim.log });
      const body = `"use strict";\n${code}\n;return { ${exports.map((n) => `${JSON.stringify(n)}: typeof ${n} === "undefined" ? undefined : ${n}`).join(", ")} };`;
      const fn = new Function("$$s", "$$c", "$$enter", "$$leave", "$$r", "$$x", "console", body) as (...a: unknown[]) => Record<string, unknown>;
      m = fn(api.$$s, api.$$c, api.$$enter, api.$$leave, api.$$r, api.$$x, consoleShim);
    } else if (req.lang === "java") {
      const compiled = compileJava(req.code);
      warnings = [...compiled.warnings];
      const fn = new Function("$$rt", "$$s", "$$c", "$$enter", "$$leave", "$$r", "$$x", compiled.code) as (...a: unknown[]) => Record<string, unknown>;
      m = fn(RT, api.$$s, api.$$c, api.$$enter, api.$$leave, api.$$r, api.$$x);
    } else return done({ error: { kind: "internal", name: "Error", message: "Python runs in its own worker." } });

    const harness = new Function(`return (${req.lang === "java" ? entry.java : entry.js});`)() as (m: unknown, i: unknown, h: typeof H) => unknown;
    const raw = harness(m, req.input, H);
    return done({ ok: true, result: H.plain(raw) });
  } catch (err) {
    return done({ error: toRunError(err, req, tracer.line) });
  }
}

function toRunError(err: unknown, req: RunRequest, line: number): RunError {
  const at = line > 0 ? { line } : {};
  if (err instanceof StepLimitError) return { kind: "step-limit", name: "Too many steps", message: err.message, ...at, hint: STEP_LIMIT_HINT };
  if (err instanceof EntryError) return { kind: "entry", name: "Can't run", message: err.message };
  if (err instanceof JsSyntaxError) return { kind: "syntax", name: "SyntaxError", message: err.message, line: err.line, col: err.col, hint: hintFor("SyntaxError", err.message, "javascript") };
  if (err instanceof JavaCompileError)
    return {
      kind: err.kind,
      name: err.kind === "unsupported" ? "Not supported" : err.kind === "syntax" ? "Syntax error" : "Compile error",
      message: err.message,
      line: err.line,
      col: err.col,
      ...(err.hint ? { hint: err.hint } : {}),
    };
  if (err instanceof SystemExit) return { kind: "runtime", name: "System.exit", message: `The program called System.exit(${err.code}) before returning.`, ...at };
  if (err instanceof JThrowable) {
    const name = err.jname;
    const hint = hintFor(name, err.jmessage ?? "", "java");
    return { kind: "runtime", name, message: err.jmessage ?? "", ...at, ...(hint ? { hint } : {}) };
  }
  if (err instanceof Error && err.name === "StackOverflowError" && req.lang === "java")
    return { kind: "runtime", name: "StackOverflowError", message: "", ...at, hint: hintFor("StackOverflowError", "", "java") };
  if (err instanceof Error) {
    let name = err.name;
    let message = err.message;
    if (err instanceof RangeError && /call stack/i.test(message)) {
      name = req.lang === "java" ? "StackOverflowError" : "RangeError";
      message = req.lang === "java" ? "" : "Maximum call stack size exceeded";
    }
    if (name === "StackOverflowError" && req.lang === "javascript") {
      name = "RangeError";
      message = "Maximum call stack size exceeded";
    }
    const hint = hintFor(name === "RangeError" && /call stack/.test(message) ? "StackOverflowError" : name, message, req.lang);
    return { kind: req.lang === "java" ? "internal" : "runtime", name, message, ...at, ...(hint ? { hint } : {}) };
  }
  return { kind: "runtime", name: "Error", message: String(err), ...at };
}
