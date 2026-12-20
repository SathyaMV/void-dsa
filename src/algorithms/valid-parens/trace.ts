import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { arrayStruct, assign, checkOp, ret, vars } from "../kit";
import type { BracketInput } from "../problems/collections";

export function traceValidParens({ s }: BracketInput): Trace {
  const r = new Recorder();
  const chars = [...s];
  const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  const stack: { id: string; value: string }[] = [];
  let declared = false, pairsDecl = false, seq = 0;
  let idx = -1, ch: string | undefined, chEnded = false;
  const snap = (stepId: string, o: Op[], focus: string[], tones: Record<string, CellTone> = {}, hl: Record<number, CellTone> = {}) => {
    const done: Record<number, CellTone> = Object.fromEntries(Array.from({ length: Math.max(0, idx) }, (_, k) => [k, "visited"]));
    r.step(stepId, {
      vars: vars({ s: [s, "string"], stack: [declared ? stack.map((x) => x.value) : undefined, "stack<char>"], pairs: [pairsDecl ? { ...pairs } : undefined, "map<char,char>"], ch: [ch, "char", { ended: chEnded }] }),
      ops: o,
      focus,
      viz: {
        structures: [
          arrayStruct({ id: "s", label: "s", values: chars, tones: { ...done, ...hl }, pointers: !chEnded && ch !== undefined && idx < chars.length ? [{ name: "ch", index: idx }] : [] }),
          ...(declared ? [{ kind: "stack" as const, id: "stack", label: "stack (open brackets)", items: stack.map((x) => ({ ...x })), tones }] : []),
        ],
        badges: [],
        stats: [{ label: "Open brackets waiting", value: stack.length }, { label: "Characters read", value: Math.max(0, Math.min(idx + 1, chars.length)) }],
      },
    });
  };
  r.call("isValid", { s });
  snap("enter", [{ type: "call", fn: "isValid" }], ["array:s"]);
  declared = true;
  snap("init", assign("stack"), ["struct:stack"]);
  pairsDecl = true;
  snap("init-pairs", assign("pairs"), ["struct:stack"]);
  for (;;) {
    idx++;
    const has = idx < chars.length;
    if (has) {
      ch = chars[idx] as string;
      chEnded = false;
    } else chEnded = ch !== undefined;
    snap("loop", [checkOp("more characters", has)], has ? ["pointer:ch"] : ["array:s"]);
    if (!has) break;
    const open = ch === "(" || ch === "[" || ch === "{";
    snap("is-open", [checkOp(`'${ch}' is an opening bracket`, open)], [`s[${idx}]`], {}, { [idx]: "compare" });
    if (open) {
      const id = `b${seq++}`;
      stack.push({ id, value: ch as string });
      snap("push", assign("stack"), [`item:${id}`, "stack:top"], { [id]: "new" });
      continue;
    }
    const want = pairs[ch as string] as string;
    if (stack.length === 0) {
      snap("check-close", [checkOp(`stack is empty`, true)], [`s[${idx}]`, "struct:stack"], {}, { [idx]: "removed" });
      snap("return-false", [ret(false)], [`s[${idx}]`], {}, { [idx]: "removed" });
      r.ret();
      return r.finish(false);
    }
    const top = stack.pop()!;
    const bad = top.value !== want;
    snap("check-close", [checkOp(`popped '${top.value}' ${bad ? "doesn't match" : "matches"} '${ch}'`, bad)], [`s[${idx}]`, "stack:top"], {}, { [idx]: bad ? "removed" : "found" });
    if (bad) {
      snap("return-false", [ret(false)], [`s[${idx}]`], {}, { [idx]: "removed" });
      r.ret();
      return r.finish(false);
    }
  }
  const ok = stack.length === 0;
  snap("return-end", [ret(ok)], ["struct:stack"], Object.fromEntries(stack.map((x) => [x.id, "removed"])));
  r.ret();
  return r.finish(ok);
}
