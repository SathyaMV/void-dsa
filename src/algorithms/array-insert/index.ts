import { parseSource } from "../../engine/source";
import { arr, finalStat, firstSince, forText, num, result } from "../kit";
import type { Approach, StepDef } from "../types";
import type { ArrayOpInput } from "../problems/arrays";
import { traceArrayInsert } from "./trace";
import javascript from "./code/insertAt.js?raw";
import java from "./code/InsertAt.java?raw";
import python from "./code/insert_at.py?raw";

const steps: Record<string, StepDef<ArrayOpInput>> = {
  enter: { label: "Start", why: "Array elements sit next to each other in memory, so inserting in the middle means making room by shifting everything after it.", explain: (e) => `Insert ${num(e, "value")} at index ${num(e, "index")} of [${arr(e, "arr").join(", ")}].` },
  grow: { label: "Make the array one longer", why: "We need one more slot at the end; its value will be overwritten.", explain: (e) => `Length is now ${arr(e, "arr").length}.`, langNotes: { java: "A Java `int[]` can't grow, so this uses an `ArrayList` (`List<Integer>`).", python: "`append` adds to the end of a list." } },
  loop: {
    label: "Next slot to fill (from the right)",
    why: "We walk from the end backwards so we never overwrite a value before it has been copied.",
    explain: (e, { lang, events }) => forText(lang, { v: "i", value: num(e, "i"), first: firstSince(e, events, "grow"), holds: result(e), cond: `${num(e, "i")} > ${num(e, "index")}`, range: `range(len(arr) - 1, index, -1)`, step: "i--" }),
    langNotes: { python: "`range(a, b, -1)` counts down from a to b + 1." },
  },
  shift: { label: "Shift one place right", why: "Copy the left neighbour into this slot.", explain: (e) => `arr[${num(e, "i")}] = arr[${num(e, "i") - 1}] = ${arr(e, "arr")[num(e, "i")]}.`, langNotes: { java: "Lists use `get` and `set` instead of `[]`." } },
  place: { label: "Write the new value", why: "The slot at index is now free.", explain: (e) => `arr[${num(e, "index")}] = ${num(e, "value")}.` },
  return: { label: "Return the array", why: "Done.", explain: (e) => `[${arr(e, "arr").join(", ")}].` },
};

export const arrayInsert: Approach<ArrayOpInput> = {
  id: "insert",
  label: "Insert at Index",
  summary: "Grow the array by one, shift every element after the index one place right, then write the value.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(1)", average: "O(n)", worst: "O(n)", space: "O(1)", why: "Inserting at the end moves nothing; inserting at the front moves all n elements. (Growing may occasionally copy the whole array, but that's O(1) on average.)" },
  metric: finalStat("Elements moved", "elements moved"),
  run: traceArrayInsert,
};
