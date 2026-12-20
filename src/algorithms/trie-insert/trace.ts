import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace } from "../../engine/types";
import { arrayStruct, assign, checkOp, ret, vars } from "../kit";
import type { TrieInput } from "../problems/trees";
import { Trie } from "../trie";

export function traceTrieInsert({ words }: TrieInput): Trace {
  const r = new Recorder();
  let t: Trie | undefined;
  let wIdx = -1, word: string | undefined, wordEnded = false;
  let node: string | undefined, nodeEnded = false;
  let ch: string | undefined, chLive = false;
  let created = 0, steps = 0;
  const snap = (stepId: string, o: Op[], focus: string[], tones: Record<string, CellTone> = {}) =>
    r.step(stepId, {
      vars: vars({
        words: [[...words], "string[]"],
        root: [t ? "TrieNode(root)" : undefined, "trie"],
        word: [word, "string", { ended: wordEnded }],
        node: [t?.ref(node), "trie", { ended: nodeEnded }],
        ch: [ch, "char", { ended: !chLive }],
      }),
      ops: o,
      focus,
      viz: {
        structures: [
          arrayStruct({ id: "words", label: "words", values: [...words], tones: Object.fromEntries(Array.from({ length: Math.max(0, wIdx) }, (_, k) => [k, "visited"])), pointers: !wordEnded && word !== undefined && wIdx < words.length ? [{ name: "word", index: wIdx }] : [] }),
          ...(t ? [t.struct({ pointers: { node: nodeEnded ? undefined : node }, tones })] : []),
        ],
        badges: word !== undefined && !wordEnded ? [{ label: "word", value: word, tone: "accent" }] : [],
        stats: [{ label: "Nodes created", value: created }, { label: "Characters processed", value: steps }],
      },
    });
  r.call("insertAll", { words: [...words] });
  snap("enter", [{ type: "call", fn: "insertAll" }], ["array:words"]);
  t = new Trie();
  snap("init-root", assign("root"), ["node:p:"]);
  for (;;) {
    wIdx++;
    const has = wIdx < words.length;
    if (node !== undefined) nodeEnded = true;
    chLive = false;
    if (has) {
      word = words[wIdx] as string;
      wordEnded = false;
    } else wordEnded = word !== undefined;
    snap("loop", [checkOp("more words", has)], has ? [`words[${wIdx}]`] : []);
    if (!has) break;
    node = "p:";
    nodeEnded = false;
    snap("start-word", assign("node"), ["node:p:"]);
    for (let k = 0; ; k++) {
      const more = k < (word as string).length;
      if (more) {
        ch = (word as string)[k] as string;
        chLive = true;
      } else chLive = false;
      snap("chars", [checkOp("more letters", more)], [`node:${node}`]);
      if (!more) break;
      steps++;
      const missing = t.child(node, ch as string) === undefined;
      snap("check-child", [checkOp(`no '${ch}' child`, missing)], [`node:${node}`], { [node]: "compare" });
      if (missing) {
        const nid = t.add(node, ch as string);
        created++;
        snap("create", assign("node.children"), [`node:${nid}`], { [nid]: "new" });
      }
      node = t.child(node, ch as string) as string;
      snap("descend", assign("node"), [`node:${node}`], { [node]: "active" });
    }
    t.nodes.get(node)!.isEnd = true;
    snap("mark-end", assign("node.isEnd"), [`node:${node}`], { [node]: "found" });
  }
  snap("return", [ret(t.words())], ["node:p:"]);
  r.ret();
  return r.finish(t.words());
}
