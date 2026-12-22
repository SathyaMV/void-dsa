/**
 * Turns live JavaScript / compiled-Java values into RValues: plain JSON with tags
 * for containers and objects, identity ids for objects (so a node keeps its id
 * from step to step) and back-references for objects already written.
 */
import type { IdMap } from "./tracer";
import type { RValue } from "./types";
import * as J from "./java/lib";

const MAX_ITEMS = 200;
const MAX_DEPTH = 40;

// ---------------------------------------------------------------- JavaScript

export function snapJs(v: unknown, _declared: string, ids: IdMap): RValue {
  const seen = new Set<object>();
  const go = (x: unknown, depth: number): RValue => {
    if (x === null || x === undefined) return null;
    switch (typeof x) {
      case "number":
        return Number.isFinite(x) ? x : { $t: "other", text: String(x) };
      case "string":
      case "boolean":
        return x;
      case "bigint":
        return { $t: "other", text: `${x}n` };
      case "function":
        return { $t: "fn", name: (x as { name?: string }).name || "anonymous" };
      case "symbol":
        return { $t: "other", text: String(x) };
    }
    const o = x as object;
    const id = ids.of(o);
    const cls = Array.isArray(o) ? "Array" : o instanceof Map ? "Map" : o instanceof Set ? "Set" : (o.constructor?.name ?? "Object");
    if (seen.has(o) || depth > MAX_DEPTH) return { $t: "ref", id, cls };
    seen.add(o);
    if (Array.isArray(o)) return { $t: "list", id, cls, items: o.slice(0, MAX_ITEMS).map((y) => go(y, depth + 1)) };
    if (o instanceof Map) return { $t: "map", id, cls, entries: [...o.entries()].slice(0, MAX_ITEMS).map(([k, val]) => [go(k, depth + 1), go(val, depth + 1)] as const) };
    if (o instanceof Set) return { $t: "set", id, cls, items: [...o].slice(0, MAX_ITEMS).map((y) => go(y, depth + 1)) };
    const fields: Record<string, RValue> = {};
    for (const [k, val] of Object.entries(o).slice(0, 50)) fields[k] = go(val, depth + 1);
    return { $t: "obj", id, cls, fields };
  };
  return go(v, 0);
}

export function typeOfJs(v: unknown): string {
  if (v === null) return "null";
  if (Array.isArray(v)) return "Array";
  if (v instanceof Map) return "Map";
  if (v instanceof Set) return "Set";
  if (typeof v === "object") return (v as object).constructor?.name ?? "object";
  if (typeof v === "number") return "number";
  return typeof v;
}

// ---------------------------------------------------------------- Java

interface JT {
  name: string;
  args: JT[];
  dims: number;
}

const typeCache = new Map<string, JT>();
/** "Map<Character, List<Integer>>[]" → structure. */
export function parseJavaType(s: string): JT {
  const hit = typeCache.get(s);
  if (hit) return hit;
  let dims = 0;
  let t = s.trim();
  while (t.endsWith("[]")) {
    dims++;
    t = t.slice(0, -2);
  }
  const lt = t.indexOf("<");
  let out: JT;
  if (lt < 0) out = { name: t, args: [], dims };
  else {
    const inner = t.slice(lt + 1, t.lastIndexOf(">"));
    const args: string[] = [];
    let depth = 0;
    let cur = "";
    for (const ch of inner) {
      if (ch === "<") depth++;
      if (ch === ">") depth--;
      if (ch === "," && depth === 0) {
        args.push(cur);
        cur = "";
      } else cur += ch;
    }
    if (cur.trim()) args.push(cur);
    out = { name: t.slice(0, lt), args: args.map(parseJavaType), dims };
  }
  typeCache.set(s, out);
  return out;
}

const elemType = (t: JT | null, i = 0): JT | null => (t ? (t.dims > 0 ? { ...t, dims: t.dims - 1 } : (t.args[i] ?? null)) : null);
const isCharType = (t: JT | null) => !!t && t.dims === 0 && (t.name === "char" || t.name === "Character");
const isDoubleType = (t: JT | null) => !!t && t.dims === 0 && (t.name === "double" || t.name === "float" || t.name === "Double" || t.name === "Float");

export function snapJava(v: unknown, declared: string, ids: IdMap): RValue {
  const seen = new Set<object>();
  const go = (x: unknown, t: JT | null, depth: number): RValue => {
    if (x === null || x === undefined) return null;
    if (typeof x === "number") {
      if (!Number.isFinite(x)) return { $t: "other", text: Number.isNaN(x) ? "NaN" : x > 0 ? "Infinity" : "-Infinity" };
      return isDoubleType(t) ? { $t: "float", v: x } : x;
    }
    if (typeof x === "string") return isCharType(t) ? { $t: "char", v: x } : x;
    if (typeof x === "boolean") return x;
    if (typeof x === "function") return { $t: "fn", name: "lambda" };
    const o = x as object;
    if (o instanceof J.JStringBuilder) return o.s;
    if (o instanceof J.JThrowable) return { $t: "other", text: o.toString() };
    const id = ids.of(o);
    const anyO = o as { $cls?: string; constructor?: { $$name?: string; $$fields?: [string, string][] } };
    const cls = Array.isArray(o) ? `${(o as J.JArray).$jt ?? "Object"}[]` : (anyO.$cls ?? anyO.constructor?.$$name ?? "Object");
    if (seen.has(o) || depth > MAX_DEPTH) return { $t: "ref", id, cls };
    seen.add(o);
    if (Array.isArray(o)) {
      const et = t && t.dims > 0 ? elemType(t) : parseJavaType((o as J.JArray).$jt ?? "Object");
      return { $t: "list", id, cls, items: o.slice(0, MAX_ITEMS).map((y) => go(y, et, depth + 1)) };
    }
    if (o instanceof J.JHashMap) {
      const kt = elemType(t, 0);
      const vt = elemType(t, 1);
      return { $t: "map", id, cls, entries: o.$entries().slice(0, MAX_ITEMS).map(([k, val]) => [go(k, kt, depth + 1), go(val, vt, depth + 1)] as const) };
    }
    if (o instanceof J.JHashSet) return { $t: "set", id, cls, items: o.$items().slice(0, MAX_ITEMS).map((y) => go(y, elemType(t), depth + 1)) };
    if (o instanceof J.JEntry) return { $t: "obj", id, cls: "Map.Entry", fields: { key: go(o.getKey(), elemType(t, 0), depth + 1), value: go(o.getValue(), elemType(t, 1), depth + 1) } };
    const items = (o as { $items?: () => unknown[] }).$items;
    if (typeof items === "function") {
      const list = items.call(o);
      const kind = (o as { $kind?: string }).$kind === "set" ? "set" : "list";
      return { $t: kind, id, cls, items: list.slice(0, MAX_ITEMS).map((y) => go(y, elemType(t), depth + 1)) } as RValue;
    }
    const fields: Record<string, RValue> = {};
    const meta = anyO.constructor?.$$fields;
    if (meta) for (const [name, ft] of meta) fields[name] = go((o as Record<string, unknown>)[name], parseJavaType(ft), depth + 1);
    else for (const [k, val] of Object.entries(o).slice(0, 50)) fields[k] = go(val, null, depth + 1);
    return { $t: "obj", id, cls, fields };
  };
  return go(v, declared ? parseJavaType(declared) : null, 0);
}

export function typeOfJava(v: unknown, declared: string): string {
  if (declared) return declared;
  if (v === null || v === undefined) return "null";
  if (typeof v === "number") return Number.isInteger(v) ? "int" : "double";
  if (typeof v === "string") return "String";
  if (typeof v === "boolean") return "boolean";
  const o = v as { $cls?: string; constructor?: { $$name?: string } };
  return o.$cls ?? o.constructor?.$$name ?? "Object";
}
