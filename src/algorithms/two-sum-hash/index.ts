import { parseSource } from "../../engine/source";
import { arr, finalStat, firstSince, forText, num, plural, result, returned, stat } from "../kit";
import type { Approach, StepDef } from "../types";
import type { PairInput } from "../problems/arrays";
import { traceTwoSumHash } from "./trace";
import javascript from "./code/twoSum.js?raw";
import java from "./code/TwoSum.java?raw";
import python from "./code/two_sum.py?raw";

const steps: Record<string, StepDef<PairInput>> = {
  enter: { label: "Start", why: "One pass with a hash map: for each number, ask whether its partner has already been seen.", explain: (e) => `Find two values in [${arr(e, "nums").join(", ")}] that add up to ${num(e, "target")}.` },
  "init-map": {
    label: "Create an empty map",
    why: "The map remembers value → index for every number we've passed, with O(1) lookups.",
    explain: () => "seen is empty.",
    langNotes: { javascript: "`Map` keeps keys of any type and has `has`/`get`/`set`.", java: "`HashMap<Integer, Integer>` stores boxed integers; `containsKey` checks for a key.", python: "A dict `{}` is Python's built-in hash map." },
  },
  loop: { label: "Next number", why: "We visit each number once.", explain: (e, { lang, events }) => forText(lang, { v: "i", value: num(e, "i"), first: firstSince(e, events, "init-map"), holds: result(e), cond: `${num(e, "i")} < nums.length`, range: "range(len(nums))" }) },
  need: { label: "Work out the partner", why: "If nums[i] is half of the pair, the other half must be target - nums[i].", explain: (e) => `need = ${num(e, "target")} - ${arr(e, "nums")[num(e, "i")]} = ${num(e, "need")}.` },
  check: {
    label: "Have we seen the partner?",
    why: "A hash lookup answers in O(1) on average, instead of scanning the array again.",
    explain: (e) => (result(e) ? `Yes! ${num(e, "need")} was seen before.` : `No, ${num(e, "need")} hasn't appeared yet.`),
    langNotes: { python: "`key in dict` checks for a key." },
  },
  "return-found": { label: "Return the pair", why: "The partner's index comes from the map; the current index is i.", explain: (e) => `Return [${(returned(e) as number[]).join(", ")}] after ${plural(stat(e, "Lookups"), "lookup")}.` },
  store: { label: "Remember this number", why: "Store it after checking, so a number can't pair with itself.", explain: (e) => `seen[${arr(e, "nums")[num(e, "i")]}] = ${num(e, "i")}.` },
  "return-none": { label: "No pair found", why: "We passed every number without finding a partner.", explain: () => "Return an empty array." },
};

export const twoSumHash: Approach<PairInput> = {
  id: "hash-map",
  label: "Hash Map",
  summary: "Walk the array once, storing each value's index; for each value check whether target - value is already stored.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(1)", average: "O(n)", worst: "O(n)", space: "O(n)", why: "One pass with O(1) average map operations gives O(n) time. The map may hold up to n entries: we trade memory for speed." },
  metric: finalStat("Lookups", "lookups"),
  run: traceTwoSumHash,
};
