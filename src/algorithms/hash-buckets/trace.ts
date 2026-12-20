import { Recorder } from "../../engine/recorder";
import type { CellTone, Op, Trace, VarEntry } from "../../engine/types";
import { arrayStruct, assign, checkOp, type LoopState, loopVarS, ret, vars } from "../kit";
import type { WordsInput } from "../problems/collections";

interface E {
  key: string;
  count: number;
}

export function traceHashBuckets({ words, size }: WordsInput): Trace {
  const r = new Recorder();
  let buckets: E[][] | undefined;
  let lookups = 0, collisions = 0, wordIdx = -1;
  const label = (e: E | null | undefined) => (e === undefined ? undefined : e === null ? null : `Entry(${e.key}, ${e.count})`);
  const bucketsVal = () => buckets?.map((ch) => ch.map((e) => `${e.key}:${e.count}`));

  const snap = (stepId: string, locals: Record<string, VarEntry>, o: Op[], focus: string[], view: { active?: number; note?: string; keyTone?: Record<string, CellTone>; wordTone?: Record<number, CellTone> } = {}) => {
    r.step(stepId, {
      vars: locals,
      ops: o,
      focus,
      viz: {
        structures: [
          arrayStruct({ id: "words", label: "words", values: [...words], tones: { ...Object.fromEntries(Array.from({ length: Math.max(0, wordIdx) }, (_, k) => [k, "visited"])), ...(view.wordTone ?? {}) }, pointers: wordIdx >= 0 && wordIdx < words.length ? [{ name: "word", index: wordIdx }] : [] }),
          ...(buckets
            ? [{ kind: "hashMap" as const, id: "buckets", label: "buckets", mode: "buckets" as const, buckets: buckets.map((ch) => ch.map((e) => ({ key: e.key, value: e.count }))), tones: view.keyTone ?? {}, ...(view.active !== undefined ? { activeBucket: view.active } : {}), ...(view.note ? { note: view.note } : {}) }]
            : []),
        ],
        badges: [],
        stats: [{ label: "Key comparisons", value: lookups }, { label: "Collisions", value: collisions }, { label: "Buckets", value: size }],
      },
    });
  };

  const hashOf = (key: string): number => {
    r.call("hashOf", { key, size });
    let h: number | undefined;
    let ch: string | undefined, chEnded = false;
    const L = () => vars({ key: [key, "string"], size: [size, "int"], h: [h, "int"], ch: [ch, "char", { ended: chEnded }] });
    snap("hash-enter", L(), [{ type: "call", fn: "hashOf" }], [`words[${wordIdx}]`], { note: `hashing "${key}"`, wordTone: { [wordIdx]: "active" } });
    h = 0;
    snap("hash-init", L(), assign("h"), [], { note: `h = 0`, wordTone: { [wordIdx]: "active" } });
    for (let k = 0; ; k++) {
      const has = k < key.length;
      if (has) {
        ch = key[k] as string;
        chEnded = false;
      } else chEnded = ch !== undefined;
      snap("hash-loop", L(), [checkOp("more characters", has)], [], { note: has ? `next letter '${ch}' (code ${ch!.charCodeAt(0)})` : `h = ${h}`, wordTone: { [wordIdx]: "active" } });
      if (!has) break;
      const before = h;
      h = (h * 31 + (ch as string).charCodeAt(0)) % size;
      snap("hash-mix", L(), assign("h"), [], { note: `(${before} × 31 + ${(ch as string).charCodeAt(0)}) % ${size} = ${h}`, wordTone: { [wordIdx]: "active" } });
    }
    snap("hash-return", L(), [ret(h)], [`bucket:buckets:${h}`], { active: h, note: `hash("${key}") = ${h}`, wordTone: { [wordIdx]: "active" } });
    r.ret();
    return h;
  };

  r.call("countWords", { words: [...words], size });
  let i: number | undefined, pyI: number | undefined, iS: LoopState = "none";
  let word: string | undefined, wordEnded = false;
  let b: number | undefined, entry: E | null | undefined, e: E | undefined, eEnded = false, pyE: E | undefined;
  let bodyEnded = false;
  const L = () =>
    vars({
      words: [[...words], "string[]"],
      size: [size, "int"],
      buckets: [bucketsVal(), "buckets"],
      i: loopVarS(i, pyI, iS),
      word: [word, "string", { ended: wordEnded }],
      b: [b, "int", { ended: bodyEnded }],
      entry: [label(entry), "entry", { ended: bodyEnded }],
      e: [label(e ?? pyE), "entry", { ended: eEnded, ...(e === undefined && pyE !== undefined ? {} : {}) }],
    });

  snap("enter", L(), [{ type: "call", fn: "countWords" }], ["array:words"]);
  buckets = [];
  snap("init-buckets", L(), assign("buckets"), []);
  for (i = 0; ; i++) {
    const h = i < size;
    iS = h ? "loop" : "check-fail";
    if (h) pyI = i;
    snap("make-loop", L(), [checkOp(`${i} < ${size}`, h)], []);
    if (!h) break;
    buckets.push([]);
    snap("make-bucket", L(), assign("buckets"), [`bucket:buckets:${i}`], { active: i });
  }
  iS = "ended";
  for (;;) {
    wordIdx++;
    const has = wordIdx < words.length;
    if (b !== undefined) bodyEnded = true;
    if (e !== undefined || pyE !== undefined) eEnded = true;
    if (has) {
      word = words[wordIdx] as string;
      wordEnded = false;
    } else wordEnded = word !== undefined;
    snap("loop", L(), [checkOp("more words", has)], has ? [`words[${wordIdx}]`] : ["array:words"]);
    if (!has) break;
    snap("hash-call", L(), [{ type: "call", fn: "hashOf" }], [`words[${wordIdx}]`], { wordTone: { [wordIdx]: "active" } });
    b = hashOf(word as string);
    bodyEnded = false;
    entry = null;
    snap("init-entry", L(), assign("entry"), [`bucket:buckets:${b}`], { active: b });
    const chain = buckets[b] as E[];
    if (chain.length > 0) collisions += chain.every((x) => x.key !== word) ? 1 : 0;
    for (let k = 0; ; k++) {
      const hk = k < chain.length;
      if (hk) {
        e = chain[k];
        pyE = e;
        eEnded = false;
      } else if (e !== undefined) eEnded = true;
      snap("scan", L(), [checkOp("more entries in this bucket", hk)], [`bucket:buckets:${b}`], { active: b, ...(hk ? { keyTone: { [e!.key]: "compare" } } : {}) });
      if (!hk) break;
      lookups++;
      const same = e!.key === word;
      snap("scan-check", L(), [checkOp(`"${e!.key}" == "${word}"`, same)], [`key:buckets:${e!.key}`], { active: b, keyTone: { [e!.key]: same ? "found" : "compare" } });
      if (same) {
        entry = e;
        snap("scan-hit", L(), assign("entry"), [`key:buckets:${e!.key}`], { active: b, keyTone: { [e!.key]: "found" } });
      }
    }
    const isNew = entry === null;
    snap("check-new", L(), [checkOp("entry is null", isNew)], [`bucket:buckets:${b}`], { active: b, note: isNew ? `"${word}" isn't in bucket ${b} yet` : `"${word}" is already in bucket ${b}` });
    if (isNew) {
      entry = { key: word as string, count: 0 };
      snap("create", L(), assign("entry"), [], { active: b, note: `new Entry("${word}")` });
      chain.push(entry);
      snap("append", L(), assign("buckets"), [`key:buckets:${word}`], { active: b, keyTone: { [word as string]: "new" }, note: chain.length > 1 ? `collision: bucket ${b} now chains ${chain.length} entries` : undefined });
    }
    (entry as E).count++;
    snap("increment", L(), assign("entry.count"), [`key:buckets:${word}`], { active: b, keyTone: { [word as string]: "found" } });
  }
  const out = buckets.map((ch) => ch.map((x) => [x.key, x.count]));
  snap("return", L(), [ret(out)], []);
  r.ret();
  return r.finish(out);
}
