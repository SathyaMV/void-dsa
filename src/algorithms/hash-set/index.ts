import { parseSource } from "../../engine/source";
import { finalStat, forEachText, num, plural, result, stat } from "../kit";
import type { Approach, StepDef } from "../types";
import type { ListInput } from "../problems/arrays";
import { traceHashSet } from "./trace";
import javascript from "./code/containsDuplicate.js?raw";
import java from "./code/ContainsDuplicate.java?raw";
import python from "./code/contains_duplicate.py?raw";

const steps: Record<string, StepDef<ListInput>> = {
  enter: { label: "Start", why: "A set remembers which values we've seen and answers \"have I seen x?\" in O(1) on average.", explain: (e) => `Check ${plural((e.vars.nums?.value as unknown[]).length, "value")} for repeats.` },
  "init-set": { label: "Create an empty set", why: "A set stores each value at most once, with no order.", explain: () => "seen is empty.", langNotes: { java: "`HashSet<Integer>` is Java's hash set.", python: "`set()` creates an empty set (`{}` would be an empty dict)." } },
  loop: { label: "Next value", why: "Visit each value once.", explain: (e) => forEachText({ v: "x", value: e.vars.x?.value, holds: result(e), source: "nums" }), langNotes: { java: "The enhanced `for (int x : nums)` visits each element." } },
  check: { label: "Seen it before?", why: "A hash lookup instead of scanning everything seen so far.", explain: (e) => (result(e) ? `${num(e, "x")} is already in the set: a duplicate!` : `${num(e, "x")} is new.`) },
  "return-true": { label: "Found a duplicate", why: "Stop at the first repeat.", explain: (e) => `Return true after ${plural(stat(e, "Lookups"), "lookup")}.` },
  add: { label: "Remember it", why: "Future values can now be checked against it.", explain: (e) => `Add ${num(e, "x")}; the set has ${stat(e, "In set")} value(s).` },
  "return-false": { label: "All distinct", why: "No value was seen twice.", explain: () => "Return false." },
};

export const hashSetDup: Approach<ListInput> = {
  id: "hash-set",
  label: "Hash Set",
  summary: "Walk the array once, adding each value to a set; a value already in the set is a duplicate.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(1)", average: "O(n)", worst: "O(n)", space: "O(n)", why: "One pass with O(1) average set operations. The set can grow to n values." },
  metric: finalStat("Lookups"),
  run: traceHashSet,
};
