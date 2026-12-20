import { parseSource } from "../../engine/source";
import { arr, finalStat, firstSince, forText, num, result } from "../kit";
import type { Approach, StepDef } from "../types";
import type { WindowInput } from "../problems/arrays";
import { traceSlidingWindow } from "./trace";
import javascript from "./code/maxWindowSum.js?raw";
import java from "./code/MaxWindowSum.java?raw";
import python from "./code/max_window_sum.py?raw";

const steps: Record<string, StepDef<WindowInput>> = {
  enter: { label: "Start", why: "Neighbouring windows share k - 1 values. Instead of re-adding them, slide the window: add the value entering, subtract the value leaving.", explain: (e) => `Largest sum of ${num(e, "k")} consecutive values in [${arr(e, "arr").join(", ")}].` },
  "init-window": { label: "Empty window", why: "window holds the sum of the current window.", explain: () => "window = 0." },
  "first-loop": { label: "Fill the first window", why: "The first k values form the first window.", explain: (e, { lang, events }) => forText(lang, { v: "i", value: num(e, "i"), first: firstSince(e, events, "init-window"), holds: result(e), cond: `${num(e, "i")} < ${num(e, "k")}`, range: "range(k)" }) },
  "first-add": { label: "Add to the window", why: "Build up the first window's sum.", explain: (e) => `window += ${arr(e, "arr")[num(e, "i")]} → ${num(e, "window")}.` },
  "init-best": { label: "First window is the best so far", why: "We have exactly one window to compare against.", explain: (e) => `best = ${num(e, "best")}.` },
  slide: {
    label: "Slide one step right",
    why: "i is the index of the value entering the window; i - k is the value leaving it.",
    explain: (e, { lang, events }) => forText(lang, { v: "i", value: num(e, "i"), first: firstSince(e, events, "init-best"), holds: result(e), cond: `${num(e, "i")} < ${arr(e, "arr").length}`, range: "range(k, len(arr))" }),
    langNotes: { javascript: "This `let i` is a new variable; the first loop's `i` no longer exists.", java: "This `int i` is a new variable; the first loop's `i` is out of scope.", python: "Python reuses the same `i`: loops don't create a new scope." },
  },
  move: {
    label: "Add the new value, drop the old",
    why: "Two operations update the sum, no matter how big k is. That's the whole trick.",
    explain: (e) => {
      const a = arr(e, "arr"), i = num(e, "i"), k = num(e, "k");
      return `window += ${a[i]} - ${a[i - k]} → ${num(e, "window")}. The window is now indexes ${i - k + 1}..${i}.`;
    },
  },
  "update-best": { label: "Keep the larger", why: "Track the maximum.", explain: (e) => `best = max(best, ${num(e, "window")}) = ${num(e, "best")}.` },
  return: { label: "Return the best", why: "The window has slid across the whole array.", explain: (e) => `Return ${num(e, "best")}.` },
};

export const slidingWindow: Approach<WindowInput> = {
  id: "sliding-window",
  label: "Sliding Window",
  summary: "Sum the first window, then slide it: add the value that enters and subtract the one that leaves.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(n)", average: "O(n)", worst: "O(n)", space: "O(1)", why: "k additions for the first window, then 2 per slide: about n + k operations, independent of how the values look." },
  metric: finalStat("Additions"),
  run: traceSlidingWindow,
};
