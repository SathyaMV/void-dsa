/// <reference lib="webworker" />
/** Runs Python on Pyodide (CPython compiled to WebAssembly), loaded on first use from the app's own files. */
import { loadPyodide, type PyodideAPI } from "pyodide";
import { ENTRIES } from "./entries";
import { runPython } from "./python/run";
import type { RunRequest } from "./types";

export type PyMessage = { id: number; kind: "run"; req: RunRequest; indexURL: string } | { id: number; kind: "test"; reqs: RunRequest[]; indexURL: string } | { id: number; kind: "warmup"; indexURL: string };

let py: Promise<PyodideAPI> | null = null;
const ready = (indexURL: string) => {
  if (!py) {
    self.postMessage({ status: "loading" });
    py = loadPyodide({ indexURL }).then((p) => {
      self.postMessage({ status: "ready" });
      return p;
    });
    py.catch((e) => {
      py = null;
      self.postMessage({ status: "error", message: String(e) });
    });
  }
  return py;
};

self.onmessage = async (ev: MessageEvent<PyMessage>) => {
  const msg = ev.data;
  try {
    const p = await ready(msg.indexURL);
    if (msg.kind === "warmup") return self.postMessage({ id: msg.id, ok: true });
    if (msg.kind === "run") return self.postMessage({ id: msg.id, result: runPython(p, msg.req, ENTRIES[msg.req.entryId]!) });
    self.postMessage({ id: msg.id, results: msg.reqs.map((r) => runPython(p, { ...r, trace: false }, ENTRIES[r.entryId]!)) });
  } catch (e) {
    self.postMessage({ id: msg.id, fatal: String(e) });
  }
};
