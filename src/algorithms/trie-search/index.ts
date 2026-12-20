import { parseSource } from "../../engine/source";
import { finalStat, result, returned, str, val } from "../kit";
import type { Approach, StepDef } from "../types";
import type { TrieInput } from "../problems/trees";
import { traceTrieSearch } from "./trace";
import javascript from "./code/search.js?raw";
import java from "./code/TrieSearch.java?raw";
import python from "./code/search.py?raw";

type Ev = Parameters<StepDef<TrieInput>["explain"]>[0];
const ch = (e: Ev) => String(e.vars.ch?.value);

const steps: Record<string, StepDef<TrieInput>> = {
  enter: { label: "Search the trie", why: "Follow one branch per letter. The cost depends on the word's length, not on how many words are stored.", explain: (e) => `Is "${str(e, "word")}" stored?` },
  init: { label: "Start at the root", why: "Every search starts from the empty prefix.", explain: () => "node = root." },
  chars: { label: "Next letter", why: "Walk down one level per letter.", explain: (e) => (result(e) ? `ch = '${ch(e)}'.` : "Every letter was found.") },
  "check-child": { label: "Is there a branch?", why: "If the letter's branch is missing, no stored word has this prefix.", explain: (e) => (result(e) ? `No '${ch(e)}' branch.` : `Found the '${ch(e)}' branch.`) },
  "return-missing": { label: "Not stored", why: "The prefix doesn't exist, so neither does the word.", explain: () => "Return false." },
  descend: { label: "Move down", why: "Continue with the next letter.", explain: (e) => `node = ${String(val(e, "node"))}.` },
  "return-end": { label: "Is it a whole word?", why: "Reaching the node isn't enough: \"ca\" is a prefix of \"cat\" but only a word if it was inserted.", explain: (e) => (returned(e) ? `Yes, "${str(e, "word")}" is marked as a word end.` : `"${str(e, "word")}" is only a prefix of other words.`) },
};

export const trieSearch: Approach<TrieInput> = {
  id: "search",
  label: "Search Word",
  summary: "Follow one child per letter from the root; the word exists if every branch exists and the last node is marked as a word end.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(1)", average: "O(L)", worst: "O(L)", space: "O(1)", why: "At most one step per letter of the query (L), independent of how many words are stored." },
  metric: finalStat("Characters checked", "characters checked"),
  run: traceTrieSearch,
};
