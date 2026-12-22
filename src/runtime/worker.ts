/// <reference lib="webworker" />
/** Runs JavaScript and Java off the UI thread; the client terminates it on timeout. */
import { executeSync } from "./exec";
import type { RunRequest } from "./types";

export type ExecMessage = { id: number; kind: "run"; req: RunRequest } | { id: number; kind: "test"; reqs: RunRequest[] };

self.onmessage = (ev: MessageEvent<ExecMessage>) => {
  const msg = ev.data;
  if (msg.kind === "run") self.postMessage({ id: msg.id, result: executeSync(msg.req) });
  else self.postMessage({ id: msg.id, results: msg.reqs.map((r) => executeSync({ ...r, trace: false })) });
};
