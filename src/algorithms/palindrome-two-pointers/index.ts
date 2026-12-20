import { parseSource } from "../../engine/source";
import { finalStat, num, result, str } from "../kit";
import type { Approach, StepDef } from "../types";
import type { StringInput } from "../problems/arrays";
import { tracePalindromeTwoPointers } from "./trace";
import javascript from "./code/isPalindrome.js?raw";
import java from "./code/IsPalindrome.java?raw";
import python from "./code/is_palindrome.py?raw";

const steps: Record<string, StepDef<StringInput>> = {
  enter: { label: "Start", why: "Compare the string's ends moving inward; no copy needed.", explain: (e) => `Is "${str(e, "s")}" a palindrome?` },
  "init-left": { label: "Left end", why: "left starts at the first character.", explain: () => "left = 0." },
  "init-right": { label: "Right end", why: "right starts at the last character.", explain: (e) => `right = ${num(e, "right")}.`, langNotes: { java: "`s.length()` is a method for strings (arrays use `.length`)." } },
  loop: { label: "Pointers haven't met?", why: "When they meet or cross, every pair has matched. (The middle character of an odd-length word doesn't need a partner.)", explain: (e) => (result(e) ? `left (${num(e, "left")}) < right (${num(e, "right")}): compare another pair.` : "The pointers met: every pair matched.") },
  check: {
    label: "Do the two characters differ?",
    why: "A palindrome needs s[left] == s[right] for every mirrored pair.",
    explain: (e) => { const s = str(e, "s"); return `'${s[num(e, "left")]}' vs '${s[num(e, "right")]}': ${result(e) ? "different, so it's not a palindrome." : "same, keep going."}`; },
    langNotes: { java: "`charAt(i)` returns a `char`; chars can be compared with `!=`.", javascript: "`s[i]` gives a one-character string." },
  },
  "return-false": { label: "Not a palindrome", why: "One mismatched pair is enough to say no.", explain: () => "Return false." },
  "move-left": { label: "Move left inward", why: "This pair matched; check the next one in.", explain: (e) => `left = ${num(e, "left")}.` },
  "move-right": { label: "Move right inward", why: "Both ends move together.", explain: (e) => `right = ${num(e, "right")}.` },
  "return-true": { label: "It's a palindrome", why: "Every mirrored pair matched.", explain: () => "Return true." },
};

export const palindromeTwoPointers: Approach<StringInput> = {
  id: "two-pointers",
  label: "Two Pointers",
  summary: "Compare characters from both ends, moving inward, and stop at the first mismatch.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(1)", average: "O(n)", worst: "O(n)", space: "O(1)", why: "At most n/2 pairs are compared, and it stops early on a mismatch. Only two indexes are stored." },
  metric: finalStat("Char operations", "character operations"),
  run: tracePalindromeTwoPointers,
};
