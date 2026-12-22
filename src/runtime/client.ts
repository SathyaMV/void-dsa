/**
 * Main-thread API for running the learner's code. Code runs in Web Workers with
 * a step limit and a hard time limit: a worker that doesn't answer in time is
 * terminated (that's the only way to stop a tight infinite loop) and replaced.
 */
import type { LanguageId } from "../engine/types";
import { ENTRIES } from "./entries";
import type { RunRequest, RunResult } from "./types";
import { RUN_TIMEOUT_MS } from "./types";

export type PythonStatus = "idle" | "loading" | "ready" | "error";

type Pending = { resolve: (v: unknown) => void; timer: number | undefined; onTimeout: () => unknown };

class WorkerPool {
  private worker: Worker | null = null;
  private pending = new Map<number, Pending>();
  private seq = 0;
  constructor(
    private readonly create: () => Worker,
    private readonly onStatus?: (data: { status: PythonStatus; message?: string }) => void,
  ) {}
  private get w(): Worker {
    if (!this.worker) {
      const w = this.create();
      w.onmessage = (ev: MessageEvent) => {
        const data = ev.data as { id?: number; status?: PythonStatus; message?: string };
        if (data.status) {
          this.onStatus?.(data as { status: PythonStatus; message?: string });
          if (data.status === "ready") for (const p of this.pending.values()) this.arm(p);
          return;
        }
        const p = data.id !== undefined ? this.pending.get(data.id) : undefined;
        if (!p) return;
        window.clearTimeout(p.timer);
        this.pending.delete(data.id!);
        p.resolve(data);
      };
      w.onerror = (e) => {
        for (const [id, p] of this.pending) {
          window.clearTimeout(p.timer);
          p.resolve({ id, fatal: e.message || "The code runner crashed." });
        }
        this.pending.clear();
        this.kill();
      };
      this.worker = w;
    }
    return this.worker;
  }
  private timeoutMs = RUN_TIMEOUT_MS;
  private armed = true;
  /** Python's timer starts only once the interpreter has loaded. */
  setArmed(armed: boolean) {
    this.armed = armed;
  }
  private arm(p: Pending) {
    if (p.timer !== undefined) return;
    p.timer = window.setTimeout(() => {
      this.kill();
      p.resolve(p.onTimeout());
    }, this.timeoutMs);
  }
  kill() {
    this.worker?.terminate();
    this.worker = null;
    for (const p of this.pending.values()) window.clearTimeout(p.timer);
    this.pending.clear();
  }
  send<T>(msg: Record<string, unknown>, timeoutMs: number, onTimeout: () => T): Promise<T | Record<string, unknown>> {
    const id = ++this.seq;
    this.timeoutMs = timeoutMs;
    return new Promise((resolve) => {
      const p: Pending = { resolve: resolve as (v: unknown) => void, timer: undefined, onTimeout };
      this.pending.set(id, p);
      if (this.armed) this.arm(p);
      this.w.postMessage({ ...msg, id });
    });
  }
}

let pyStatus: PythonStatus = "idle";
const pyListeners = new Set<(s: PythonStatus) => void>();
export const getPythonStatus = () => pyStatus;
export function onPythonStatus(f: (s: PythonStatus) => void) {
  pyListeners.add(f);
  return () => pyListeners.delete(f);
}
const setPy = (s: PythonStatus) => {
  pyStatus = s;
  py.setArmed(s === "ready");
  pyListeners.forEach((f) => f(s));
};

const exec = new WorkerPool(() => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }));
const py = new WorkerPool(
  () => new Worker(new URL("./pyWorker.ts", import.meta.url), { type: "module" }),
  (d) => setPy(d.status),
);
py.setArmed(false);

const indexURL = () => new URL("pyodide/", document.baseURI).toString();

const timeoutResult = (lang: LanguageId): RunResult => ({
  ok: false,
  steps: [],
  stdout: "",
  ms: RUN_TIMEOUT_MS,
  error: {
    kind: "timeout",
    name: "Took too long",
    message: `Your code ran for more than ${RUN_TIMEOUT_MS / 1000} seconds and was stopped.`,
    hint:
      lang === "python"
        ? "Something runs for a very long time without finishing (often an infinite loop inside one line, like a huge range). Try a smaller input or check the loop conditions."
        : "Something runs for a very long time without finishing, usually an infinite loop. Check that every loop moves toward its exit condition.",
  },
});

const fatalResult = (message: string): RunResult => ({ ok: false, steps: [], stdout: "", ms: 0, error: { kind: "internal", name: "Runner error", message } });

export function prepareInput(entryId: string, input: unknown): unknown {
  const entry = ENTRIES[entryId];
  return JSON.parse(JSON.stringify(entry?.prepare ? entry.prepare(input) : input));
}

/** Runs once with tracing, for the visualizer. */
export async function runUserCode(req: { lang: LanguageId; code: string; entryId: string; input: unknown }): Promise<RunResult> {
  const r: RunRequest = { lang: req.lang, code: req.code, entryId: req.entryId, input: prepareInput(req.entryId, req.input), trace: true };
  type Reply = { result?: RunResult; fatal?: string } & Partial<RunResult>;
  const unwrap = (res: Reply): RunResult => {
    if (res.result) return res.result;
    if (res.fatal) {
      if (req.lang === "python") setPy("error");
      return fatalResult(res.fatal);
    }
    return res as RunResult;
  };
  if (req.lang === "python") {
    if (pyStatus === "idle" || pyStatus === "error") setPy("loading");
    return unwrap(
      (await py.send({ kind: "run", req: r, indexURL: indexURL() }, RUN_TIMEOUT_MS, () => {
        setPy("idle");
        return timeoutResult("python");
      })) as Reply,
    );
  }
  return unwrap((await exec.send({ kind: "run", req: r }, RUN_TIMEOUT_MS, () => timeoutResult(req.lang))) as Reply);
}

/** Runs many inputs without tracing, for "Run tests". */
export async function runBatch(req: { lang: LanguageId; code: string; entryId: string; inputs: unknown[] }): Promise<RunResult[]> {
  const reqs: RunRequest[] = req.inputs.map((input) => ({ lang: req.lang, code: req.code, entryId: req.entryId, input: prepareInput(req.entryId, input), trace: false }));
  const timeout = RUN_TIMEOUT_MS * 2;
  const pool = req.lang === "python" ? py : exec;
  if (req.lang === "python" && (pyStatus === "idle" || pyStatus === "error")) setPy("loading");
  const res = (await pool.send({ kind: "test", reqs, ...(req.lang === "python" ? { indexURL: indexURL() } : {}) }, timeout, () => {
    if (req.lang === "python") setPy("idle");
    return { results: reqs.map(() => timeoutResult(req.lang)) };
  })) as { results?: RunResult[]; fatal?: string };
  return res.results ?? reqs.map(() => fatalResult(res.fatal ?? "The code runner failed."));
}

/** Starts loading Python in the background (e.g. when the learner switches to Python and opens the editor). */
export function warmUpPython() {
  if (pyStatus !== "idle") return;
  setPy("loading");
  void py.send({ kind: "warmup", indexURL: indexURL() }, 120_000, () => ({}));
}
