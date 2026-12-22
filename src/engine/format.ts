import type { LanguageId, TypeKind, Value, VarEntry } from "./types";

/** Display a value the way the selected language would print it. */
export function formatValue(v: Value | undefined, lang: LanguageId = "javascript"): string {
  if (v === undefined) return "—";
  if (v === null) return lang === "python" ? "None" : "null";
  if (typeof v === "boolean") return lang === "python" ? (v ? "True" : "False") : String(v);
  if (typeof v === "string") return lang === "python" ? `'${v}'` : JSON.stringify(v);
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : String(+v.toFixed(4));
  if (Array.isArray(v)) return `[${v.map((x) => formatValue(x, lang)).join(", ")}]`;
  const entries = Object.entries(v as Record<string, Value>).map(([k, x]) => `${k}: ${formatValue(x, lang)}`);
  return `{${entries.join(", ")}}`;
}

const isIntKey = (k: string) => /^-?\d+$/.test(k);

/** The value a variable has in a given language at this step (undefined = doesn't exist there). */
export function effectiveValue(entry: VarEntry | undefined, lang: LanguageId): Value | undefined {
  if (!entry) return undefined;
  if (entry.absentIn?.includes(lang)) return undefined;
  if (entry.alt && lang in entry.alt) return entry.alt[lang];
  return entry.value;
}

/** Display a variable, taking its kind into account (Java arrays use braces, maps print per language...). */
export function formatVar(entry: VarEntry, lang: LanguageId): string {
  const kind = entry.kind;
  const v = effectiveValue(entry, lang);
  if (v === undefined) return "—";
  if (v === null) return formatValue(v, lang);
  switch (kind) {
    case "dynamic":
      return formatRValue(v, lang);
    case "int[]":
      return lang === "java" && Array.isArray(v) ? `{${v.map((x) => formatValue(x, lang)).join(", ")}}` : formatValue(v, lang);
    case "int[][]":
      return lang === "java" && Array.isArray(v)
        ? `{${v.map((row) => (Array.isArray(row) ? `{${row.join(", ")}}` : formatValue(row, lang))).join(", ")}}`
        : formatValue(v, lang);
    case "string[]":
      return lang === "java" && Array.isArray(v) ? `{${v.map((x) => formatValue(x, lang)).join(", ")}}` : formatValue(v, lang);
    case "char":
      return lang === "java" ? `'${String(v)}'` : formatValue(v, lang);
    case "node":
    case "tree":
    case "trie":
    case "entry":
      return String(v);
    case "buckets":
      return Array.isArray(v) ? `[${v.map((b) => (Array.isArray(b) ? `[${b.join(", ")}]` : String(b))).join(", ")}]` : String(v);
    case "map<char,char>": {
      if (typeof v !== "object" || Array.isArray(v)) return formatValue(v, lang);
      const q = lang === "java" ? "'" : lang === "python" ? "'" : '"';
      const entries = Object.entries(v as Record<string, Value>);
      if (lang === "java") return `{${entries.map(([k, x]) => `${k}=${String(x)}`).join(", ")}}`;
      return `{${entries.map(([k, x]) => `${q}${k}${q}: ${q}${String(x)}${q}`).join(", ")}}`;
    }
    case "set<int>":
      if (!Array.isArray(v)) return formatValue(v, lang);
      if (v.length === 0) return lang === "python" ? "set()" : lang === "java" ? "[]" : "Set(0) {}";
      return lang === "java" ? `[${v.join(", ")}]` : lang === "javascript" ? `Set(${v.length}) {${v.join(", ")}}` : `{${v.join(", ")}}`;
    case "map<int,int>":
    case "map<string,int>":
    case "map<int,int[]>": {
      if (typeof v !== "object" || Array.isArray(v)) return formatValue(v, lang);
      const entries = Object.entries(v as Record<string, Value>);
      const key = (k: string) => (isIntKey(k) ? k : lang === "python" ? `'${k}'` : `"${k}"`);
      const val = (x: Value) => (Array.isArray(x) ? `[${x.join(", ")}]` : formatValue(x, lang));
      if (lang === "java") return `{${entries.map(([k, x]) => `${isIntKey(k) ? k : k}=${val(x)}`).join(", ")}}`;
      if (lang === "javascript") return `Map(${entries.length}) {${entries.map(([k, x]) => `${key(k)} => ${val(x)}`).join(", ")}}`;
      return `{${entries.map(([k, x]) => `${key(k)}: ${val(x)}`).join(", ")}}`;
    }
    default:
      return formatValue(v, lang);
  }
}

const TYPE_LABELS: Record<TypeKind, Record<LanguageId, string>> = {
  int: { javascript: "number", java: "int", python: "int" },
  "int[]": { javascript: "number[]", java: "int[]", python: "list[int]" },
  "int[][]": { javascript: "number[][]", java: "int[][]", python: "list[list[int]]" },
  bool: { javascript: "boolean", java: "boolean", python: "bool" },
  string: { javascript: "string", java: "String", python: "str" },
  char: { javascript: "string", java: "char", python: "str" },
  "string[]": { javascript: "string[]", java: "String[]", python: "list[str]" },
  "int|null": { javascript: "number | null", java: "Integer", python: "int | None" },
  "map<int,int>": { javascript: "Map<number, number>", java: "HashMap<Integer, Integer>", python: "dict[int, int]" },
  "map<string,int>": { javascript: "Map<string, number>", java: "HashMap<String, Integer>", python: "dict[str, int]" },
  "map<int,int[]>": { javascript: "Map<number, number[]>", java: "Map<Integer, List<Integer>>", python: "dict[int, list[int]]" },
  "map<char,char>": { javascript: "object", java: "Map<Character, Character>", python: "dict[str, str]" },
  "list<int>": { javascript: "number[]", java: "List<Integer>", python: "list[int]" },
  "list<int[]>": { javascript: "number[][]", java: "List<List<Integer>>", python: "list[list[int]]" },
  entry: { javascript: "Entry", java: "Entry", python: "Entry" },
  buckets: { javascript: "Entry[][]", java: "List<List<Entry>>", python: "list[list[Entry]]" },
  "set<int>": { javascript: "Set<number>", java: "HashSet<Integer>", python: "set[int]" },
  dynamic: { javascript: "value", java: "Object", python: "object" },
  "stack<int>": { javascript: "number[]", java: "Deque<Integer>", python: "list[int]" },
  "stack<char>": { javascript: "string[]", java: "Deque<Character>", python: "list[str]" },
  "queue<int>": { javascript: "number[]", java: "Queue<Integer>", python: "deque[int]" },
  node: { javascript: "ListNode", java: "ListNode", python: "ListNode" },
  tree: { javascript: "TreeNode", java: "TreeNode", python: "TreeNode" },
  trie: { javascript: "TrieNode", java: "TrieNode", python: "TrieNode" },
};

export const typeLabel = (kind: TypeKind, lang: LanguageId, entry?: { typeLabel?: string }): string => entry?.typeLabel ?? TYPE_LABELS[kind][lang];

/** Kinds that live on the heap and are passed by reference in all three languages. */
export const isReferenceKind = (kind: TypeKind): boolean => !["int", "bool", "string", "char", "int|null", "dynamic"].includes(kind);

/** For a variable entry: does its current value live on the heap (list, map, object...)? */
export const isReferenceEntry = (e: { kind: TypeKind; value: Value }): boolean => (e.kind === "dynamic" ? isRefValue(e.value) : isReferenceKind(e.kind));

type Tagged = { $t: string; [k: string]: unknown };
const tagged = (v: Value): Tagged | null => (v !== null && typeof v === "object" && !Array.isArray(v) && typeof (v as Tagged).$t === "string" ? (v as Tagged) : null);

/** Heap values (lists, maps, sets, objects) from running user code. */
export const isRefValue = (v: Value): boolean => {
  const t = tagged(v);
  return !!t && ["list", "map", "set", "obj", "ref"].includes(t.$t);
};

/** Display a value captured from the learner's running code, the way their language prints it. */
export function formatRValue(v: Value, lang: LanguageId, depth = 0): string {
  if (v === null || v === undefined) return lang === "python" ? "None" : "null";
  if (typeof v === "boolean") return lang === "python" ? (v ? "True" : "False") : String(v);
  if (typeof v === "number") return String(v);
  if (typeof v === "string") return lang === "python" ? `'${v}'` : JSON.stringify(v);
  const t = tagged(v);
  if (!t) return formatValue(v, lang);
  const inner = (x: unknown) => (depth > 2 ? "…" : formatRValue(x as Value, lang, depth + 1));
  const many = <T,>(xs: readonly T[], f: (x: T) => string) => {
    const shown = xs.slice(0, 12).map(f);
    return xs.length > 12 ? [...shown, `… ${xs.length - 12} more`] : shown;
  };
  switch (t.$t) {
    case "char":
      return `'${t.v as string}'`;
    case "float": {
      const n = t.v as number;
      return Number.isInteger(n) ? `${n}.0` : String(+n.toPrecision(12));
    }
    case "list": {
      const items = many(t.items as Value[], inner);
      const cls = t.cls as string;
      if (lang === "java" && cls.endsWith("[]")) return `{${items.join(", ")}}`;
      if (lang === "python" && cls === "tuple") return `(${items.join(", ")}${items.length === 1 ? "," : ""})`;
      if (lang === "python" && cls === "deque") return `deque([${items.join(", ")}])`;
      return `[${items.join(", ")}]`;
    }
    case "set": {
      const items = many(t.items as Value[], inner);
      if (lang === "python") return items.length ? `{${items.join(", ")}}` : "set()";
      if (lang === "javascript") return `Set(${(t.items as unknown[]).length}) {${items.join(", ")}}`;
      return `[${items.join(", ")}]`;
    }
    case "map": {
      const entries = many(t.entries as [Value, Value][], ([k, x]) => (lang === "java" ? `${depth ? inner(k) : stripQuotes(inner(k))}=${inner(x)}` : lang === "javascript" ? `${inner(k)} => ${inner(x)}` : `${inner(k)}: ${inner(x)}`));
      if (lang === "javascript" && t.cls === "Map") return `Map(${(t.entries as unknown[]).length}) {${entries.join(", ")}}`;
      return `{${entries.join(lang === "java" ? ", " : ", ")}}`;
    }
    case "obj": {
      const f = t.fields as Record<string, Value>;
      const label = ["val", "value", "data", "key"].find((k) => k in f && (f[k] === null || typeof f[k] !== "object" || tagged(f[k])?.$t === "char" || tagged(f[k])?.$t === "float"));
      if (label) return `${t.cls}(${inner(f[label])})`;
      if (depth > 1) return `${t.cls}{…}`;
      const parts = Object.entries(f).slice(0, 4).map(([k, x]) => `${k}: ${inner(x)}`);
      return `${t.cls} {${parts.join(", ")}${Object.keys(f).length > 4 ? ", …" : ""}}`;
    }
    case "ref":
      return `${t.cls}#${t.id}`;
    case "fn":
      return lang === "python" ? `<function ${t.name}>` : `${t.name}()`;
    case "other":
      return String(t.text);
  }
  return formatValue(v, lang);
}

const stripQuotes = (s: string) => (/^["'].*["']$/.test(s) && s.length >= 2 ? s.slice(1, -1) : s);
