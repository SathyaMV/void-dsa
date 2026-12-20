import { parseSource } from "../../engine/source";
import { finalStat, firstSince, forEachText, forText, num, result, str, val } from "../kit";
import type { Approach, StepDef } from "../types";
import type { WordsInput } from "../problems/collections";
import { traceHashBuckets } from "./trace";
import javascript from "./code/countWords.js?raw";
import java from "./code/CountWords.java?raw";
import python from "./code/count_words.py?raw";

type Ev = Parameters<StepDef<WordsInput>["explain"]>[0];
const chOf = (e: Ev) => String(e.vars.ch?.value);

const steps: Record<string, StepDef<WordsInput>> = {
  enter: { label: "Start", why: "Count how often each word appears, using our own hash table: an array of buckets, where a hash function picks the bucket for each key.", explain: (e) => `Count ${(e.vars.words?.value as string[]).length} words using ${num(e, "size")} buckets.` },
  "init-buckets": { label: "Create the bucket array", why: "Each bucket is a small list (a chain) of entries whose keys hash to it.", explain: () => "buckets = []." },
  "make-loop": { label: "One bucket per slot", why: "Create size empty buckets.", explain: (e, { lang, events }) => forText(lang, { v: "i", value: num(e, "i"), first: firstSince(e, events, "init-buckets"), holds: result(e), cond: `${num(e, "i")} < ${num(e, "size")}`, range: "range(size)" }) },
  "make-bucket": { label: "Add an empty bucket", why: "Every bucket starts empty.", explain: (e) => `Bucket ${num(e, "i")} created.` },
  loop: { label: "Next word", why: "Insert or update each word in the table.", explain: (e) => forEachText({ v: "word", value: e.vars.word?.value, holds: result(e), source: "words" }) },
  "hash-call": { label: "Hash the word", why: "The hash function turns a key into a bucket number, so we only look in one bucket instead of everywhere.", explain: (e) => `Call hashOf("${str(e, "word")}", ${num(e, "size")}).` },
  "hash-enter": { label: "Start hashing", why: "A good hash spreads keys evenly and always gives the same number for the same key.", explain: (e) => `Hash "${str(e, "key")}".` },
  "hash-init": { label: "Start from 0", why: "h accumulates a number from the letters.", explain: () => "h = 0." },
  "hash-loop": { label: "Next letter", why: "Every letter contributes, so \"cat\" and \"act\" usually land in different buckets.", explain: (e) => (result(e) ? `ch = '${chOf(e)}'.` : `Done: h = ${num(e, "h")}.`) },
  "hash-mix": {
    label: "Mix the letter in",
    why: "Multiplying by 31 (a small prime) makes the letter's position matter; % size keeps h a valid bucket index.",
    explain: (e) => `h = (h × 31 + code of '${chOf(e)}') % ${num(e, "size")} = ${num(e, "h")}.`,
    langNotes: { javascript: "`charCodeAt(0)` gives a character's numeric code.", java: "A `char` is already a number, so it can be added directly.", python: "`ord(ch)` gives a character's numeric code." },
  },
  "hash-return": { label: "Return the bucket number", why: "This bucket is the only place this key can be.", explain: (e) => `hash("${str(e, "key")}") = ${num(e, "h")}.` },
  "init-entry": { label: "Not found yet", why: "entry will point at this word's entry if the bucket already has one.", explain: (e) => `Look in bucket ${num(e, "b")}. entry = null.` },
  scan: { label: "Next entry in the bucket", why: "Several keys can share a bucket (a collision), so we check each entry in the chain.", explain: (e) => (result(e) ? `Look at ${String(val(e, "e"))}.` : `End of bucket ${num(e, "b")}.`) },
  "scan-check": { label: "Same key?", why: "Only an exact key match is the same word.", explain: (e) => (result(e) ? `Yes, this entry is "${str(e, "word")}".` : `No, this is a different word that happens to share the bucket.`), langNotes: { java: "Compare strings with `.equals()`." } },
  "scan-hit": { label: "Remember the match", why: "We'll increment this entry's count.", explain: () => "entry = e." },
  "check-new": { label: "First time seeing this word?", why: "If no entry matched, we need a new one.", explain: (e) => (result(e) ? "Yes, create an entry." : "No, reuse the existing entry.") },
  create: { label: "Create an entry", why: "A new key starts with count 0.", explain: (e) => `entry = Entry("${str(e, "word")}").`, langNotes: { python: "Calling a class creates an object; there's no `new` keyword." } },
  append: { label: "Add it to the bucket", why: "If the bucket already had entries, this is a collision: the chain just gets longer.", explain: (e) => `Bucket ${num(e, "b")} now has ${(e.vars.buckets?.value as string[][])[num(e, "b")]?.length} entr${(e.vars.buckets?.value as string[][])[num(e, "b")]?.length === 1 ? "y" : "ies"}.` },
  increment: { label: "Count it", why: "One more occurrence.", explain: (e) => `${String(val(e, "entry"))}.`, langNotes: { python: "`+= 1`; Python has no `++`." } },
  return: { label: "Return the table", why: "Every word has been counted.", explain: () => "Return the buckets." },
};

export const hashBuckets: Approach<WordsInput> = {
  id: "separate-chaining",
  label: "Separate Chaining",
  summary: "Hash each key to a bucket; keep a small list per bucket so colliding keys can share it.",
  sources: { javascript: parseSource(javascript), java: parseSource(java), python: parseSource(python) },
  steps,
  complexity: { best: "O(1) per op", average: "O(1) per op", worst: "O(n) per op", space: "O(n + m)", why: "With a good hash and enough buckets, each chain stays short, so lookups are O(1) on average (plus hashing the key's letters). If every key lands in one bucket, a lookup scans all n entries. Real hash maps grow their bucket array to keep chains short." },
  metric: finalStat("Key comparisons", "key comparisons"),
  run: traceHashBuckets,
};
