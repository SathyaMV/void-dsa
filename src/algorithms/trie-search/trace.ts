import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { assign, checkOp, ret, vars } from "../kit";
import type { TrieInput } from "../problems/trees";
import { Trie } from "../trie";

export function traceTrieSearch({ words, query }: TrieInput): Trace {
  const r = new Recorder();
  const t = Trie.of(words);
  let node: string | undefined;
  let ch: string | undefined, chLive = false;
  const path: string[] = [];
  let steps = 0;
  const snap = (stepId: string, o: Op[], focus: string[], tones: Record<string, CellTone> = {}) =>
    r.step(stepId, {
      vars: vars({ root: ["TrieNode(root)", "trie"], word: [query, "string"], node: [t.ref(node), "trie"], ch: [ch, "char", { ended: !chLive }] }),
      ops: o,
      focus,
      viz: {
        structures: [t.struct({ pointers: { node }, tones: { ...Object.fromEntries(path.map((id) => [id, "visited"])), ...tones } })],
        badges: [{ label: "search", value: query, tone: "accent" }],
        stats: [{ label: "Characters checked", value: steps }, { label: "Words stored", value: t.words().length }],
      },
    });
  r.call("search", { word: query });
  snap("enter", [{ type: "call", fn: "search" }], ["node:p:"]);
  node = "p:";
  path.push(node);
  snap("init", assign("node"), ["node:p:"]);
  for (let k = 0; ; k++) {
    const more = k < query.length;
    if (more) {
      ch = query[k] as string;
      chLive = true;
    } else chLive = false;
    snap("chars", [checkOp("more letters", more)], [`node:${node}`]);
    if (!more) break;
    steps++;
    const missing = t.child(node, ch as string) === undefined;
    snap("check-child", [checkOp(`no '${ch}' child`, missing)], [`node:${node}`], { [node]: "compare" });
    if (missing) {
      snap("return-missing", [ret(false)], [`node:${node}`], { [node]: "removed" });
      r.ret();
      return r.finish(false);
    }
    node = t.child(node, ch as string) as string;
    path.push(node);
    snap("descend", assign("node"), [`node:${node}`], { [node]: "active" });
  }
  const end = t.nodes.get(node)!.isEnd;
  snap("return-end", [ret(end)], [`node:${node}`], { [node]: end ? "found" : "removed" });
  r.ret();
  return r.finish(end);
}
