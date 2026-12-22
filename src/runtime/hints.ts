/** Beginner-friendly explanations of common runtime errors, keyed by error name. */
import type { LanguageId } from "../engine/types";

const COMMON: Record<string, string> = {
  ArrayIndexOutOfBoundsException: "Valid indexes go from 0 to length - 1. Check loop bounds (i < arr.length, not i <=) and index arithmetic like mid + 1.",
  IndexOutOfBoundsException: "Valid indexes go from 0 to size() - 1. Check loop bounds and that the list isn't empty.",
  StringIndexOutOfBoundsException: "Valid positions go from 0 to length() - 1.",
  IndexError: "Valid indexes go from 0 to len(x) - 1 (or -len(x) to -1). Check loop bounds and index arithmetic.",
  NullPointerException: "Something was null when you used it. Check for null before following a reference (node != null), and that objects are created with new.",
  ArithmeticException: "Integer division or remainder by zero. Check the divisor first.",
  ZeroDivisionError: "Division or modulo by zero. Check the divisor first.",
  StackOverflowError: "The recursion never stops. Check the base case and that each call moves toward it.",
  RecursionError: "The recursion never stops. Check the base case and that each call moves toward it.",
  NoSuchElementException: "You removed or read from an empty collection. Check isEmpty() first.",
  EmptyStackException: "pop() or peek() on an empty Stack. Check isEmpty() first.",
  ConcurrentModificationException: "A collection was changed while a for-each loop was iterating over it. Use an Iterator's remove(), or collect changes and apply them after the loop.",
  NumberFormatException: "The text isn't a valid number.",
  ClassCastException: "A value was used as a type it isn't.",
  NegativeArraySizeException: "Array sizes can't be negative.",
  UnsupportedOperationException: "This collection can't be changed (for example one made by List.of or Arrays.asList).",
  KeyError: "That key isn't in the dictionary. Use `key in d` or d.get(key) first.",
  TypeError: "A value was used with an operation or argument of the wrong type.",
  NameError: "That name isn't defined (yet). Check spelling and that it is assigned before it's used.",
  UnboundLocalError: "The variable is read before it's assigned in this function.",
  AttributeError: "The object doesn't have that attribute or method. Check spelling, and whether the value is None.",
  ValueError: "The value has the right type but an invalid content.",
  ReferenceError: "That name isn't defined. Declare it with let or const before using it.",
  RangeError: "A value is out of its allowed range. If the message mentions the call stack, the recursion never stops: check the base case.",
  IndentationError: "Python uses indentation to group code: make blocks line up, using 4 spaces.",
  SyntaxError: "The code isn't valid syntax. Check brackets, colons and quotes around this line.",
};

export function hintFor(name: string, message: string, lang: LanguageId): string | undefined {
  if (lang === "javascript" && name === "TypeError") {
    const m = /Cannot read propert(?:y|ies) of (null|undefined)(?: \(reading '([^']+)'\))?/.exec(message);
    if (m) return `You used .${m[2] ?? "something"} on a value that is ${m[1]}. Check for ${m[1]} before following a reference (node !== null).`;
    if (/is not a function/.test(message)) return "That value isn't a function. Check the name and that it's defined.";
    if (/is not iterable/.test(message)) return "for...of needs an array, string, Map or Set.";
  }
  if (lang === "python" && name === "TypeError") {
    if (/NoneType/.test(message)) return "A value is None where an object or number was expected. Check for None before using it.";
    if (/list indices must be integers/.test(message)) return "Indexes must be ints: use // for integer division (e.g. (lo + hi) // 2).";
    if (/takes \d+ positional argument/.test(message)) return "The function was called with a different number of arguments than it declares.";
  }
  if (lang === "python" && name === "AttributeError" && /NoneType/.test(message)) return "You used an attribute on None. Check for None before following a reference (node is not None).";
  return COMMON[name];
}

export const STEP_LIMIT_HINT = "Is there a loop that never ends? Make sure the loop variable moves toward the exit condition, or that recursion reaches its base case. Step back from the end to see what repeats.";
