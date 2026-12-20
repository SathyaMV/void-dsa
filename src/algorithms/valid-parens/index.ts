import { parseSource } from "../../engine/source";
import { forEachText, result, returned } from "../kit";
import type { Approach, StepDef } from "../types";
import type { BracketInput } from "../problems/collections";
import { traceValidParens } from "./trace";
import javascript from "./code/isValid.js?raw";
import java from "./code/ValidParentheses.java?raw";
import python from "./code/is_valid.py?raw";

const ch = (e: Parameters<StepDef<BracketInput>["explain"]>[0]) => String(e.vars.ch?.value);
const stackSize = (e: Parameters<StepDef<BracketInput>["explain"]>[0]) => (e.vars.stack?.value as string[]).length;

const steps: Record<string, StepDef<BracketInput>> = {
  enter: { label: "Start", why: "Brackets must close in the reverse order they opened. A stack remembers the most recent unclosed bracket, which is exactly the one that must close next.", explain: (e) => `Check "${String(e.vars.s?.value)}".` },
  init: { label: "Empty stack", why: "It will hold opening brackets that are still waiting for their partner.", explain: () => "stack is empty." },
  "init-pairs": { label: "Closing → opening lookup", why: "For each closing bracket we need to know which opening bracket it matches.", explain: () => "pairs maps ) → (, ] → [, } → {.", langNotes: { java: "`Map.of(...)` creates a small fixed map.", javascript: "A plain object works as a small lookup table." } },
  loop: { label: "Next character", why: "Read the string left to right.", explain: (e) => forEachText({ v: "ch", value: result(e) ? ch(e) : undefined, holds: result(e), source: "s" }), langNotes: { java: "`toCharArray()` lets the for-each loop visit each `char`." } },
  "is-open": { label: "Opening bracket?", why: "Openers are pushed; closers must match.", explain: (e) => (result(e) ? `'${ch(e)}' opens a group.` : `'${ch(e)}' closes a group.`) },
  push: { label: "Push it", why: "It waits on the stack until its partner arrives.", explain: (e) => `Push '${ch(e)}'. ${stackSize(e)} waiting.` },
  "check-close": {
    label: "Does it close the latest opener?",
    why: "The stack's top is the most recent unclosed bracket. If the stack is empty, or the top is the wrong type, the string is invalid.",
    explain: (e) => {
      const op = e.ops.find((o) => o.type === "check");
      const text = op && op.type === "check" ? op.text : "";
      if (text.startsWith("stack is empty")) return `'${ch(e)}' has nothing to close: the stack is empty.`;
      return result(e) ? `${text.replace("popped", "Popped")}: wrong type of bracket.` : `${text.replace("popped", "Popped")}. Good.`;
    },
    langNotes: { javascript: "`||` stops early: if the stack is empty, `pop()` never runs.", python: "`not stack` is true for an empty list. `or` stops early, like `||`.", java: "`.equals` compares `Character` objects by value." },
  },
  "return-false": { label: "Invalid", why: "One bad closer is enough.", explain: () => "Return false." },
  "return-end": { label: "Anything left open?", why: "Every opener must be closed. Leftovers on the stack mean the string is incomplete.", explain: (e) => (returned(e) ? "The stack is empty: every bracket matched. Valid!" : `${stackSize(e)} opener(s) never closed. Invalid.`) },
};

export const validParens: Approach<BracketInput> = {
  id: "stack",
  label: "Stack",
  summary: "Push opening brackets; each closing bracket must match the bracket on top of the stack.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(1)", average: "O(n)", worst: "O(n)", space: "O(n)", why: "Each character is pushed or popped at most once. In the worst case (all openers) the stack holds n characters." },
  run: traceValidParens,
};
