import { parseSource } from "../../engine/source";
import { finalStat, result, str } from "../kit";
import type { Approach, StepDef } from "../types";
import type { StringInput } from "../problems/arrays";
import { tracePalindromeReverse } from "./trace";
import javascript from "./code/isPalindrome.js?raw";
import java from "./code/IsPalindrome.java?raw";
import python from "./code/is_palindrome.py?raw";

const steps: Record<string, StepDef<StringInput>> = {
  enter: { label: "Start", why: "A palindrome reads the same forwards and backwards. The simplest check: reverse it and compare.", explain: (e) => `Is "${str(e, "s")}" a palindrome?` },
  reverse: {
    label: "Build the reversed copy",
    why: "Creating the reversed string costs O(n) time and O(n) extra memory.",
    explain: (e) => `rev = "${str(e, "rev")}".`,
    langNotes: {
      javascript: "Strings have no `reverse`, so we split into an array of characters, reverse it, and join it back.",
      java: "`StringBuilder` has a `reverse()` method; `toString()` turns it back into a `String`.",
      python: "The slice `s[::-1]` walks the string backwards (step -1).",
    },
  },
  compare: {
    label: "Compare and return",
    why: "Two strings are equal when every character matches.",
    explain: (e) => (result(e) ? `"${str(e, "s")}" == "${str(e, "rev")}": it's a palindrome.` : `"${str(e, "s")}" != "${str(e, "rev")}": not a palindrome (the first mismatch is highlighted).`),
    langNotes: { java: "Use `.equals()` for strings: `==` compares references, not text.", javascript: "`===` compares string contents." },
  },
};

export const palindromeReverse: Approach<StringInput> = {
  id: "reverse",
  label: "Reverse & Compare",
  summary: "Make a reversed copy of the string and check whether it equals the original.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(n)", average: "O(n)", worst: "O(n)", space: "O(n)", why: "Reversing always touches all n characters and stores a full copy, even if the very first characters already differ." },
  metric: finalStat("Char operations", "character operations"),
  run: tracePalindromeReverse,
};
