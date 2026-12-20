import { parseSource } from "../../engine/source";
import { arr, finalStat, firstSince, forText, num, result } from "../kit";
import type { Approach, StepDef } from "../types";
import type { WindowInput } from "../problems/arrays";
import { traceWindowBrute } from "./trace";
import javascript from "./code/maxWindowSum.js?raw";
import java from "./code/MaxWindowSum.java?raw";
import python from "./code/max_window_sum.py?raw";

const steps: Record<string, StepDef<WindowInput>> = {
  enter: { label: "Start", why: "Find the largest sum of k consecutive values. Brute force re-adds every window from scratch.", explain: (e) => `Largest sum of ${num(e, "k")} consecutive values in [${arr(e, "arr").join(", ")}].` },
  "init-best": { label: "Best so far = 0", why: "All values here are 0 or more, so any window's sum is at least 0. (With negative numbers you'd start from the first window instead.)", explain: () => "best = 0." },
  outer: { label: "Next window", why: "start is where the window begins; the last window starts at n - k.", explain: (e, { lang, events }) => forText(lang, { v: "start", value: num(e, "start"), first: firstSince(e, events, "init-best"), holds: result(e), cond: `${num(e, "start")} <= ${arr(e, "arr").length - num(e, "k")}`, range: "range(len(arr) - k + 1)" }) },
  "init-total": { label: "Reset the total", why: "Each window is summed from zero; this repeated work is what sliding window avoids.", explain: () => "total = 0." },
  inner: { label: "Next value in the window", why: "i walks over the k values of this window.", explain: (e, { lang, events }) => forText(lang, { v: "i", value: num(e, "i"), first: firstSince(e, events, "init-total"), holds: result(e), cond: `${num(e, "i")} < ${num(e, "start") + num(e, "k")}`, range: "range(start, start + k)" }) },
  add: { label: "Add it", why: "Accumulate the window's sum.", explain: (e) => `total += ${arr(e, "arr")[num(e, "i")]} → ${num(e, "total")}.` },
  "update-best": { label: "Keep the larger", why: "best always holds the largest window sum seen so far.", explain: (e) => `best = max(best, ${num(e, "total")}) = ${num(e, "best")}.` },
  return: { label: "Return the best", why: "Every window has been checked.", explain: (e) => `Return ${num(e, "best")}.` },
};

export const windowBrute: Approach<WindowInput> = {
  id: "brute-force",
  label: "Brute Force",
  summary: "For every starting position, add up the next k values from scratch.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(n·k)", average: "O(n·k)", worst: "O(n·k)", space: "O(1)", why: "There are n - k + 1 windows and each costs k additions. For k close to n/2 that's about n²/4." },
  metric: finalStat("Additions"),
  run: traceWindowBrute,
};
