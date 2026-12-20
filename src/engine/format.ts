import type { LanguageId, TypeKind, Value } from "./types";

/** Display a value the way the selected language would print it. */
export function formatValue(v: Value | undefined, lang: LanguageId = "javascript"): string {
  if (v === undefined) return "—";
  if (v === null) return lang === "python" ? "None" : "null";
  if (typeof v === "boolean") return lang === "python" ? (v ? "True" : "False") : String(v);
  if (typeof v === "string") return JSON.stringify(v);
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : String(+v.toFixed(4));
  if (Array.isArray(v)) {
    const inner = v.map((x) => formatValue(x, lang)).join(", ");
    return lang === "java" ? `{${inner}}` : `[${inner}]`;
  }
  const entries = Object.entries(v as Record<string, Value>).map(([k, x]) => `${k}: ${formatValue(x, lang)}`);
  return `{${entries.join(", ")}}`;
}

const TYPE_LABELS: Record<TypeKind, Record<LanguageId, string>> = {
  int: { javascript: "number", java: "int", python: "int" },
  "int[]": { javascript: "number[]", java: "int[]", python: "list[int]" },
  bool: { javascript: "boolean", java: "boolean", python: "bool" },
  string: { javascript: "string", java: "String", python: "str" },
  "int|null": { javascript: "number | null", java: "Integer", python: "int | None" },
  "map<int,int>": { javascript: "Map<number, number>", java: "HashMap<Integer, Integer>", python: "dict[int, int]" },
};

export const typeLabel = (kind: TypeKind, lang: LanguageId): string => TYPE_LABELS[kind][lang];

/** True for kinds that live on the heap and are passed by reference in all three languages. */
export const isReferenceKind = (kind: TypeKind): boolean => kind === "int[]" || kind === "map<int,int>";
