import { parseSource } from "../../engine/source";
import { arr, finalStat, firstSince, forText, num, result } from "../kit";
import type { Approach, StepDef } from "../types";
import type { ArrayOpInput } from "../problems/arrays";
import { traceArrayDelete } from "./trace";
import javascript from "./code/deleteAt.js?raw";
import java from "./code/DeleteAt.java?raw";
import python from "./code/delete_at.py?raw";

const steps: Record<string, StepDef<ArrayOpInput>> = {
  enter: { label: "Start", why: "Deleting from the middle leaves a gap, so every later element shifts one place left to close it.", explain: (e) => `Delete index ${num(e, "index")} (value ${arr(e, "arr")[num(e, "index")]}) from [${arr(e, "arr").join(", ")}].` },
  loop: { label: "Next slot to close", why: "Walk left to right so each value is copied before it's overwritten.", explain: (e, { lang, events }) => forText(lang, { v: "i", value: num(e, "i"), first: firstSince(e, events, "enter"), holds: result(e), cond: `${num(e, "i")} < ${arr(e, "arr").length - 1}`, range: "range(index, len(arr) - 1)" }) },
  shift: { label: "Shift one place left", why: "Copy the right neighbour into this slot.", explain: (e) => `arr[${num(e, "i")}] = arr[${num(e, "i") + 1}] = ${arr(e, "arr")[num(e, "i")]}.` },
  shrink: { label: "Drop the last slot", why: "The last value now appears twice; remove the extra copy at the end.", explain: (e) => `Length is now ${arr(e, "arr").length}.`, langNotes: { java: "`remove(int index)` removes by position.", python: "`pop()` removes the last item." } },
  return: { label: "Return the array", why: "Done.", explain: (e) => `[${arr(e, "arr").join(", ")}].` },
};

export const arrayDelete: Approach<ArrayOpInput> = {
  id: "delete",
  label: "Delete at Index",
  summary: "Shift every element after the index one place left, then remove the last slot.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(1)", average: "O(n)", worst: "O(n)", space: "O(1)", why: "Deleting the last element moves nothing; deleting the first moves n - 1 elements." },
  metric: finalStat("Elements moved", "elements moved"),
  run: traceArrayDelete,
};
