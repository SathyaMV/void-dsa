/**
 * Runs a learner's Python on CPython (Pyodide) with sys.settrace recording every
 * executed line of their code, the variables of each frame on the call stack,
 * return values and printed output. Works in a Web Worker and in Node (tests).
 */
import type { PyodideAPI } from "pyodide";
import type { Entry } from "../entries";
import { hintFor, STEP_LIMIT_HINT } from "../hints";
import type { RunError, RunRequest, RunResult } from "../types";
import { MAX_STEPS } from "../types";

const DRIVER = String.raw`
import sys, json, types

class _VdStepLimit(BaseException):
    pass

class _VdOut:
    def __init__(self):
        self.parts = []
        self.n = 0
    def write(self, s):
        if self.n < 100000:
            self.parts.append(s)
            self.n += len(s)
        return len(s)
    def flush(self):
        pass
    def getvalue(self):
        return "".join(self.parts)

_VD_FN = (types.FunctionType, types.BuiltinFunctionType, types.MethodType, type, types.LambdaType)

def _vd_run(code, call, prelude, inp_json, trace, max_steps, entry_fn):
    out = _VdOut()
    old_stdout = sys.stdout
    sys.stdout = out
    steps = []
    ids = {}
    keep = []

    def oid(o):
        k = id(o)
        if k not in ids:
            ids[k] = len(ids) + 1
            keep.append(o)
        return ids[k]

    def tname(v):
        return "None" if v is None else type(v).__name__

    def snap(v, depth, seen):
        if v is None:
            return None
        if isinstance(v, bool):
            return v
        if isinstance(v, int):
            return v if -9007199254740991 <= v <= 9007199254740991 else {"$t": "other", "text": str(v)}
        if isinstance(v, float):
            if v != v or v in (float("inf"), float("-inf")):
                return {"$t": "other", "text": repr(v)}
            return {"$t": "float", "v": v}
        if isinstance(v, str):
            return v if len(v) <= 2000 else v[:2000]
        if isinstance(v, _VD_FN):
            return {"$t": "fn", "name": getattr(v, "__name__", "function")}
        if isinstance(v, types.ModuleType):
            return {"$t": "other", "text": "<module " + v.__name__ + ">"}
        i = oid(v)
        cls = type(v).__name__
        if i in seen or depth > 40:
            return {"$t": "ref", "id": i, "cls": cls}
        seen.add(i)
        if isinstance(v, (list, tuple)) or cls == "deque":
            return {"$t": "list", "id": i, "cls": cls, "items": [snap(x, depth + 1, seen) for x in list(v)[:200]]}
        if isinstance(v, dict):
            return {"$t": "map", "id": i, "cls": cls, "entries": [[snap(k, depth + 1, seen), snap(x, depth + 1, seen)] for k, x in list(v.items())[:200]]}
        if isinstance(v, (set, frozenset)):
            return {"$t": "set", "id": i, "cls": cls, "items": [snap(x, depth + 1, seen) for x in list(v)[:200]]}
        fields = None
        if hasattr(v, "__dict__"):
            fields = {k: snap(x, depth + 1, seen) for k, x in list(vars(v).items())[:50] if not k.startswith("__")}
        elif hasattr(type(v), "__slots__"):
            fields = {k: snap(getattr(v, k, None), depth + 1, seen) for k in type(v).__slots__}
        if fields is not None:
            return {"$t": "obj", "id": i, "cls": cls, "fields": fields}
        r = repr(v)
        return {"$t": "other", "text": r[:200]}

    def user_frames(frame):
        chain = []
        f = frame
        while f is not None:
            c = f.f_code
            if c.co_filename == "<user>" and not c.co_name.startswith("<"):
                chain.append(f)
            f = f.f_back
        chain.reverse()
        return chain

    def snap_frame(f):
        vs = []
        for k, x in list(f.f_locals.items()):
            if k.startswith("__"):
                continue
            vs.append({"name": k, "value": snap(x, 0, set()), "type": tname(x)})
        return {"fn": f.f_code.co_name, "line": f.f_lineno, "vars": vs}

    count = [0]
    raising = set()
    active = [0]

    def tracer(frame, event, arg):
        c = frame.f_code
        if c.co_filename != "<user>" or c.co_name.startswith("<"):
            return None
        if active[0] <= 0:
            return tracer
        if event == "exception":
            raising.add(id(frame))
            return tracer
        if event == "line":
            raising.discard(id(frame))
        if event == "return" and id(frame) in raising:
            raising.discard(id(frame))
            return tracer
        if event == "line" or event == "return":
            count[0] += 1
            if count[0] > max_steps:
                raise _VdStepLimit()
            if trace:
                st = {"line": frame.f_lineno, "kind": event, "frames": [snap_frame(f) for f in user_frames(frame)], "out": out.n}
                if event == "return":
                    st["returned"] = snap(arg, 0, set())
                steps.append(st)
        return tracer

    def last_user_line(e):
        line = None
        tb = e.__traceback__
        while tb is not None:
            if tb.tb_frame.f_code.co_filename == "<user>":
                line = tb.tb_lineno
            tb = tb.tb_next
        return line

    def finish(payload):
        payload["steps"] = steps
        payload["stdout"] = out.getvalue()
        return json.dumps(payload, default=lambda o: sorted(o) if isinstance(o, (set, frozenset)) else repr(o))

    try:
        try:
            compiled = compile(code, "<user>", "exec")
        except SyntaxError as e:
            return finish({"error": {"kind": "syntax", "name": type(e).__name__, "message": e.msg, "line": e.lineno, "col": e.offset}})
        mod = types.ModuleType("user")
        exec(compiled, mod.__dict__)
        # Trace only while the learner's function runs, not while the harness builds inputs.
        orig = getattr(mod, entry_fn, None)
        if callable(orig):
            def entry(*a, **k):
                active[0] += 1
                try:
                    return orig(*a, **k)
                finally:
                    active[0] -= 1
            setattr(mod, entry_fn, entry)
        env = {"mod": mod}
        exec(prelude, env)
        env["inp"] = json.loads(inp_json)
        sys.settrace(tracer)
        try:
            res = eval(call, env)
        finally:
            sys.settrace(None)
        return finish({"result": res})
    except _VdStepLimit:
        return finish({"error": {"kind": "step-limit"}})
    except AttributeError as e:
        if getattr(e, "obj", None) is not None and isinstance(e.obj, types.ModuleType) and e.obj.__name__ == "user":
            return finish({"error": {"kind": "entry", "name": e.name}})
        return finish({"error": {"kind": "runtime", "name": type(e).__name__, "message": str(e), "line": last_user_line(e)}})
    except BaseException as e:
        return finish({"error": {"kind": "runtime", "name": type(e).__name__, "message": str(e), "line": last_user_line(e)}})
    finally:
        sys.settrace(None)
        sys.stdout = old_stdout
`;

let installed = new WeakSet<object>();

export function installDriver(py: PyodideAPI) {
  if (installed.has(py)) return;
  py.runPython(DRIVER);
  installed.add(py);
}

interface RawPy {
  result?: unknown;
  steps: RunResult["steps"];
  stdout: string;
  error?: { kind: string; name?: string; message?: string; line?: number | null; col?: number | null };
}

export function runPython(py: PyodideAPI, req: RunRequest, entry: Entry): RunResult {
  const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
  installDriver(py);
  const fn = py.globals.get("_vd_run") as (...a: unknown[]) => string;
  const json = fn(req.code, entry.py, entry.pyPrelude ?? "", JSON.stringify(req.input), req.trace, req.maxSteps ?? MAX_STEPS, entry.fn.python);
  const raw = JSON.parse(json) as RawPy;
  const ms = (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;
  const lastLine = raw.steps.length ? raw.steps[raw.steps.length - 1]!.line : undefined;
  if (!raw.error) return { ok: true, result: raw.result, steps: raw.steps, stdout: raw.stdout, ms };
  const e = raw.error;
  let error: RunError;
  if (e.kind === "step-limit") error = { kind: "step-limit", name: "Too many steps", message: `Stopped after ${(req.maxSteps ?? MAX_STEPS).toLocaleString("en-US")} steps.`, ...(lastLine ? { line: lastLine } : {}), hint: STEP_LIMIT_HINT };
  else if (e.kind === "entry") error = { kind: "entry", name: "Can't run", message: `Couldn't find a function named ${e.name}. The visualizer calls ${entry.fn.python}(...) with the input, so keep that name.` };
  else {
    const name = e.name ?? "Error";
    const message = e.message ?? "";
    const hint = hintFor(name, message, "python");
    error = { kind: e.kind === "syntax" ? "syntax" : "runtime", name, message, ...(e.line ? { line: e.line } : lastLine ? { line: lastLine } : {}), ...(e.col ? { col: e.col } : {}), ...(hint ? { hint } : {}) };
  }
  return { ok: false, steps: raw.steps, stdout: raw.stdout, ms, error };
}

/** For tests: forget installed interpreters. */
export function resetDriverCache() {
  installed = new WeakSet();
}
