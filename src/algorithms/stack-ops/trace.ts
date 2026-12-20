import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Structure, Trace } from "../../engine/types";
import { arrayStruct, assign, checkOp, type LoopState, loopVarS, ret, vars } from "../kit";
import type { OpsInput } from "../problems/collections";

/** Shared by the stack and queue demos: they differ only in which end items leave from. */
export function traceContainerOps(input: OpsInput, kind: "stack" | "queue"): Trace {
  const r = new Recorder();
  const { ops, vals } = input;
  const add = kind === "stack" ? "push" : "enqueue";
  const remove = kind === "stack" ? "pop" : "dequeue";
  const look = kind === "stack" ? "peek" : "front";
  const items: { id: string; value: number }[] = [];
  let seq = 0;
  let declared = false, outDecl = false;
  const out: number[] = [];
  let k: number | undefined, pyK: number | undefined, kS: LoopState = "none";
  let opsDone = 0;
  const snap = (stepId: string, o: Op[], focus: string[], tones: Record<string, CellTone> = {}, opsTone: Record<number, CellTone> = {}) => {
    const container: Structure =
      kind === "stack" ? { kind: "stack", id: "stack", label: "stack", items: items.map((x) => ({ ...x })), tones } : { kind: "queue", id: "queue", label: "queue", items: items.map((x) => ({ ...x })), tones };
    r.step(stepId, {
      vars: vars({
        ops: [[...ops], "string[]"],
        vals: [[...vals], "int[]"],
        [kind]: [declared ? items.map((x) => x.value) : undefined, kind === "stack" ? "stack<int>" : "queue<int>"],
        out: [outDecl ? [...out] : undefined, "list<int>"],
        k: loopVarS(k, pyK, kS),
      }),
      ops: o,
      focus,
      viz: {
        structures: [
          arrayStruct({ id: "ops", label: "ops", values: ops.map((x, j) => (x === add ? `${x} ${vals[j]}` : x)), tones: { ...Object.fromEntries(Array.from({ length: opsDone }, (_, j) => [j, "visited"])), ...opsTone }, pointers: kS === "loop" && k !== undefined ? [{ name: "k", index: k }] : [] }),
          ...(declared ? [container] : []),
          arrayStruct({ id: "out", label: "out", values: [...out], emptyText: outDecl ? "empty" : "not created yet" }),
        ],
        badges: [],
        stats: [{ label: "Size", value: items.length }, { label: "Operations done", value: opsDone }],
      },
    });
  };
  r.call(kind === "stack" ? "runStack" : "runQueue", { ops: [...ops], vals: [...vals] });
  snap("enter", [{ type: "call", fn: kind === "stack" ? "runStack" : "runQueue" }], ["array:ops"]);
  declared = true;
  snap("init", assign(kind), [`struct:${kind}`]);
  outDecl = true;
  snap("init-out", assign("out"), ["array:out"]);
  for (k = 0; ; k++) {
    const h = k < ops.length;
    kS = h ? "loop" : "check-fail";
    if (h) pyK = k;
    snap("loop", [checkOp(`${k} < ${ops.length}`, h)], h ? ["pointer:k"] : ["array:out"]);
    if (!h) break;
    const op = ops[k] as string;
    snap(`is-${add}`, [checkOp(`ops[${k}] == "${add}"`, op === add)], [`ops[${k}]`], {}, { [k]: "compare" });
    if (op === add) {
      const id = `i${seq++}`;
      items.push({ id, value: vals[k] as number });
      opsDone++;
      snap(add, assign(kind), [`item:${id}`, `${kind}:${kind === "stack" ? "top" : "rear"}`], { [id]: "new" });
      continue;
    }
    snap(`is-${remove}`, [checkOp(`ops[${k}] == "${remove}"`, op === remove)], [`ops[${k}]`], {}, { [k]: "compare" });
    if (op === remove) {
      const taken = kind === "stack" ? items.pop()! : items.shift()!;
      out.push(taken.value);
      opsDone++;
      snap(remove, assign(kind, "out"), [`out[${out.length - 1}]`, `${kind}:${kind === "stack" ? "top" : "front"}`]);
    } else {
      const seen = kind === "stack" ? items[items.length - 1]! : items[0]!;
      out.push(seen.value);
      opsDone++;
      snap(look, assign("out"), [`item:${seen.id}`, `out[${out.length - 1}]`], { [seen.id]: "found" });
    }
  }
  kS = "ended";
  snap("return", [ret([...out])], ["array:out"]);
  r.ret();
  return r.finish([...out]);
}

export const traceStackOps = (i: OpsInput) => traceContainerOps(i, "stack");
