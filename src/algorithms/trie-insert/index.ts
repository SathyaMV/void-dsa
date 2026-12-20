import { parseSource } from "../../engine/source";
import { finalStat, forEachText, result, str, val } from "../kit";
import type { Approach, StepDef } from "../types";
import type { TrieInput } from "../problems/trees";
import { traceTrieInsert } from "./trace";
import javascript from "./code/insertAll.js?raw";
import java from "./code/InsertAll.java?raw";
import python from "./code/insert_all.py?raw";

type Ev = Parameters<StepDef<TrieInput>["explain"]>[0];
const ch = (e: Ev) => String(e.vars.ch?.value);

const steps: Record<string, StepDef<TrieInput>> = {
  enter: { label: "Build a trie", why: "A trie (prefix tree) stores words letter by letter. Words that share a prefix share the same path, so \"car\" and \"cat\" share \"ca\".", explain: (e) => `Insert ${(e.vars.words?.value as string[]).length} words.` },
  "init-root": { label: "Create the root", why: "The root represents the empty prefix.", explain: () => "root = new TrieNode()." },
  loop: { label: "Next word", why: "Insert each word.", explain: (e) => forEachText({ v: "word", value: e.vars.word?.value, holds: result(e), source: "words" }) },
  "start-word": { label: "Start at the root", why: "Every word starts from the empty prefix.", explain: (e) => `Insert "${str(e, "word")}" from the root.` },
  chars: { label: "Next letter", why: "Walk down one level per letter.", explain: (e) => (result(e) ? `ch = '${ch(e)}'.` : `All letters of "${str(e, "word")}" placed.`) },
  "check-child": { label: "Is there a branch for this letter?", why: "If an earlier word already created this branch, we reuse it.", explain: (e) => (result(e) ? `No '${ch(e)}' branch yet.` : `A '${ch(e)}' branch exists: reuse it.`), langNotes: { java: "`containsKey` checks the map.", python: "`not in` checks a dict's keys." } },
  create: { label: "Create the branch", why: "A new node for this letter.", explain: (e) => `Add a '${ch(e)}' child.` },
  descend: { label: "Move down", why: "node now represents a longer prefix.", explain: (e) => `node = ${String(val(e, "node"))}.` },
  "mark-end": { label: "Mark the end of the word", why: "Without this flag we couldn't tell \"car\" (a word) from \"ca\" (just a prefix).", explain: (e) => `"${str(e, "word")}" ends here.` },
  return: { label: "Return the root", why: "The whole trie hangs off the root.", explain: () => "Return root." },
};

export const trieInsert: Approach<TrieInput> = {
  id: "insert",
  label: "Insert Words",
  summary: "For each word, follow (or create) one child per letter from the root, then mark the last node as a word end.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(L) per word", average: "O(L) per word", worst: "O(L) per word", space: "O(total letters)", why: "Inserting a word of length L visits L nodes, no matter how many words are stored. In the worst case (no shared prefixes) every letter needs its own node." },
  metric: finalStat("Characters processed", "characters processed"),
  run: traceTrieInsert,
};
