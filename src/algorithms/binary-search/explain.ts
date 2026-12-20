import { formatValue } from "../../engine/format";
import type { LanguageId, TraceEvent } from "../../engine/types";
import type { StepDef } from "../types";
import type { SearchInput } from "../problems/searching";

/** Read an int variable from the event; throws if the trace is missing it (caught by tests). */
const num = (e: TraceEvent, name: string): number => {
  const v = e.vars[name]?.value;
  if (typeof v !== "number") throw new Error(`Step ${e.stepId}: variable "${name}" is not a number`);
  return v;
};

const before = (e: TraceEvent, name: string): number | undefined => {
  const c = e.changed.find((x) => x.name === name);
  return typeof c?.from === "number" ? c.from : undefined;
};

const compareResult = (e: TraceEvent): boolean => {
  const op = e.ops.find((o) => o.type === "compare");
  if (!op || op.type !== "compare") throw new Error(`Step ${e.stepId}: missing compare op`);
  return op.result;
};

const stat = (e: TraceEvent, label: string): number => Number(e.viz.stats.find((s) => s.label === label)?.value ?? 0);

const midFormula = (l: number, r: number, lang: LanguageId): string => {
  switch (lang) {
    case "javascript":
      return `Math.floor((${l} + ${r}) / 2) = Math.floor(${(l + r) / 2})`;
    case "java":
      return `${l} + (${r} - ${l}) / 2 = ${l} + ${r - l} / 2 = ${l} + ${Math.floor((r - l) / 2)}`;
    case "python":
      return `(${l} + ${r}) // 2 = ${l + r} // 2`;
  }
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export const binarySearchSteps: Record<string, StepDef<SearchInput>> = {
  enter: {
    label: "Start the search",
    why: "Binary search only works on a sorted array. Because the numbers are in order, one comparison tells us which half the target must be in, so we can throw the other half away.",
    explain: (e, { lang }) => {
      const arr = e.vars.arr?.value as number[];
      return `The function is called with an array of ${plural(arr.length, "number")}, ${formatValue(arr, lang)}, and the target ${num(e, "target")}. We'll keep narrowing the part of the array where the target could be.`;
    },
    langNotes: {
      javascript: "JavaScript doesn't make you write types: `arr` and `target` can hold any value.",
      java: "`public static int` means the method returns an `int` and can be called without creating an object. `int[] arr` is a fixed-size array of integers.",
      python: "`def` defines a function. Python doesn't make you write types, and `arr` is a list.",
    },
  },

  "init-left": {
    label: "Set the left boundary",
    why: "We need to remember where the part of the array we're still searching starts. At the beginning, that's the very first element.",
    explain: (e) => `left = ${num(e, "left")}. The search space starts at the first index, so every element is still "in play".`,
    langNotes: {
      javascript: "`let` (not `const`) because left will change later.",
      java: "`int left = 0;` declares an integer variable and sets it in one line.",
      python: "Python creates a variable the first time you assign to it. No keyword or type needed.",
    },
  },

  "init-right": {
    label: "Set the right boundary",
    why: "We also need to remember where the search space ends: the last valid index, which is one less than the length because indexes start at 0.",
    explain: (e, { lang }) => {
      const len = (e.vars.arr?.value as number[]).length;
      const expr = lang === "python" ? "len(arr) - 1" : "arr.length - 1";
      return `right = ${expr} = ${len} - 1 = ${num(e, "right")}. The search space is now indexes ${num(e, "left")} to ${num(e, "right")}: all ${plural(len, "element")}.`;
    },
    langNotes: {
      javascript: "`arr.length` is a property, so there are no parentheses.",
      java: "For arrays, `length` is a field: `arr.length` with no parentheses (unlike `String.length()`).",
      python: "`len(arr)` is a built-in function that works on lists, strings and more.",
    },
  },

  "loop-check": {
    label: "Is there anything left to search?",
    why: "As long as left hasn't passed right, at least one element could still be the target. When left passes right, the search space is empty.",
    explain: (e) => {
      const l = num(e, "left");
      const r = num(e, "right");
      return compareResult(e)
        ? `Is left (${l}) ≤ right (${r})? Yes. ${plural(r - l + 1, "element")} still could be the target, so we run the loop body again.`
        : `Is left (${l}) ≤ right (${r})? No. left has moved past right, so there's nothing left to search. The loop stops.`;
    },
    langNotes: {
      python: "No parentheses or braces: the colon starts the loop and indentation marks its body.",
    },
  },

  "compute-mid": {
    label: "Find the middle",
    why: "Checking the middle element splits the search space into two halves. Whatever the answer, we can discard one half.",
    explain: (e, { lang }) => {
      const l = num(e, "left");
      const r = num(e, "right");
      const m = num(e, "mid");
      const arr = e.vars.arr?.value as number[];
      return `mid = ${midFormula(l, r, lang)} = ${m}. The middle element is arr[${m}] = ${arr[m]}.`;
    },
    langNotes: {
      javascript: "In JavaScript `/` always gives a decimal (7 / 2 = 3.5), so `Math.floor` rounds down to a whole index.",
      java: "Dividing two ints in Java drops the decimal automatically. `left + (right - left) / 2` gives the same index as `(left + right) / 2` but can't overflow when the numbers are huge.",
      python: "`//` is floor division: divide and round down in one step. A single `/` would give a float like 3.5.",
    },
  },

  "check-found": {
    label: "Is the middle the target?",
    why: "If the middle element is exactly what we want, we're done and can stop immediately.",
    explain: (e) => {
      const m = num(e, "mid");
      const v = (e.vars.arr?.value as number[])[m];
      const t = num(e, "target");
      return compareResult(e)
        ? `Is arr[${m}] (${v}) equal to the target (${t})? Yes! We found it.`
        : `Is arr[${m}] (${v}) equal to the target (${t})? No, so we decide which half to keep.`;
    },
    langNotes: {
      javascript: "`===` compares value and type without converting. Prefer it over `==`.",
      java: "`==` compares primitive ints by value. For objects like `String`, you'd use `.equals()` instead.",
      python: "`==` compares values.",
    },
  },

  "return-found": {
    label: "Return the index",
    why: "The caller wants to know WHERE the target is, so we return its index.",
    explain: (e) => {
      const m = num(e, "mid");
      const c = stat(e, "Comparisons");
      const n = (e.vars.arr?.value as number[]).length;
      return `Return ${m}: the target ${num(e, "target")} is at index ${m}. It took ${plural(c, "comparison")} on an array of ${n}; a linear search could need up to ${n}.`;
    },
  },

  "check-less": {
    label: "Is the middle too small?",
    why: "Because the array is sorted, comparing the middle with the target tells us which side the target must be on.",
    explain: (e) => {
      const m = num(e, "mid");
      const l = num(e, "left");
      const r = num(e, "right");
      const v = (e.vars.arr?.value as number[])[m];
      const t = num(e, "target");
      return compareResult(e)
        ? `Is arr[${m}] (${v}) less than the target (${t})? Yes. Everything from index ${l} to ${m} is ${v} or smaller, so the target must be to the right. We'll drop that left part.`
        : `Is arr[${m}] (${v}) less than the target (${t})? No, ${v} is bigger. Everything from index ${m} to ${r} is too big, so the target must be to the left.`;
    },
    langNotes: {
      python: "`elif` is Python's way of writing `else if`.",
    },
  },

  "move-left": {
    label: "Search the right half",
    why: "The target can only be after mid, so the new search space starts one past mid. (mid itself was already checked.)",
    explain: (e) => {
      const l = num(e, "left");
      const r = num(e, "right");
      const old = before(e, "left");
      const oldSize = old === undefined ? undefined : r - old + 1;
      return `left = mid + 1 = ${num(e, "mid")} + 1 = ${l}. ${oldSize !== undefined ? `The search space shrinks from ${oldSize} to ${Math.max(0, r - l + 1)}.` : ""}`.trim();
    },
  },

  "move-right": {
    label: "Search the left half",
    why: "The target can only be before mid, so the new search space ends one before mid. (mid itself was already checked.)",
    explain: (e) => {
      const l = num(e, "left");
      const r = num(e, "right");
      const old = before(e, "right");
      const oldSize = old === undefined ? undefined : old - l + 1;
      return `right = mid - 1 = ${num(e, "mid")} - 1 = ${r}. ${oldSize !== undefined ? `The search space shrinks from ${oldSize} to ${Math.max(0, r - l + 1)}.` : ""}`.trim();
    },
  },

  "return-not-found": {
    label: "Report \"not found\"",
    why: "If the loop ends without finding the target, it isn't in the array. -1 can never be a real index, so it's the usual way to say \"not found\".",
    explain: (e) => {
      const c = stat(e, "Comparisons");
      return `left (${num(e, "left")}) passed right (${num(e, "right")}), so ${num(e, "target")} isn't in the array. Return -1 after ${plural(c, "comparison")}.`;
    },
  },
};
