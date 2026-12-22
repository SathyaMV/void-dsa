/**
 * Helpers that compiled Java calls at run time ($$rt), plus Java's static
 * library classes (Math, Integer, Arrays, Collections, ...).
 */
import * as J from "./lib";
import { JThrowable, S, str, tag, thr, type JArray } from "./lib";

// ---------------------------------------------------------------- null & bounds checks (Java 14+ helpful NPE messages)

const q = (d: string) => `"${d}"`;

export function nn<T>(o: T, what: string, d: string): T {
  if (o === null || o === undefined) {
    const [kind, name] = what.split(":");
    switch (kind) {
      case "field":
        thr("NullPointerException", `Cannot read field "${name}" because ${q(d)} is null`);
        break;
      case "assign":
        thr("NullPointerException", `Cannot assign field "${name}" because ${q(d)} is null`);
        break;
      case "length":
        thr("NullPointerException", `Cannot read the array length because ${q(d)} is null`);
        break;
      case "invoke":
        thr("NullPointerException", `Cannot invoke "${name}" because ${q(d)} is null`);
        break;
      case "iterate":
        thr("NullPointerException", `Cannot iterate over ${q(d)} because it is null`);
        break;
      case "throw":
        thr("NullPointerException", `Cannot throw exception because ${q(d)} is null`);
        break;
      case "switch":
        thr("NullPointerException", `Cannot switch on ${q(d)} because it is null`);
        break;
      default:
        thr("NullPointerException", `${q(d)} is null`);
    }
  }
  return o;
}

const arrName = (a: JArray) => {
  const t = a?.$jt ?? "object";
  return ["int", "long", "double", "float", "char", "boolean", "byte", "short"].includes(t) ? `${t} array` : "object array";
};

export function ag(a: JArray, i: number, d: string): unknown {
  if (a === null || a === undefined) thr("NullPointerException", `Cannot load from array because ${q(d)} is null`);
  if (i < 0 || i >= a.length) thr("ArrayIndexOutOfBoundsException", `Index ${i} out of bounds for length ${a.length}`);
  return a[i];
}

export function as<T>(a: JArray, i: number, v: T, d: string): T {
  if (a === null || a === undefined) thr("NullPointerException", `Cannot store to ${arrName(a)} because ${q(d)} is null`);
  if (i < 0 || i >= a.length) thr("ArrayIndexOutOfBoundsException", `Index ${i} out of bounds for length ${a.length}`);
  a[i] = v;
  return v;
}

/** a[i] op= v, a[i]++ ... */
export function au(a: JArray, i: number, fn: (x: unknown) => unknown, post: boolean, d: string): unknown {
  const old = ag(a, i, d);
  const nv = fn(old);
  a[i] = nv;
  return post ? old : nv;
}

/** o.f op= v, o.f++ ... */
export function fu(o: Record<string, unknown>, f: string, fn: (x: unknown) => unknown, post: boolean, d: string): unknown {
  nn(o, `field:${f}`, d);
  const old = o[f];
  const nv = fn(old);
  o[f] = nv;
  return post ? old : nv;
}

/** Unboxing: Integer → int throws NullPointerException on null. */
export function u<T>(v: T, d: string, type = "Integer"): T {
  if (v === null || v === undefined) {
    const m = type === "Boolean" ? "booleanValue" : type === "Character" ? "charValue" : type === "Double" ? "doubleValue" : type === "Long" ? "longValue" : "intValue";
    thr("NullPointerException", `Cannot invoke "java.lang.${type}.${m}()" because ${q(d)} is null`);
  }
  return v;
}

export function thrw(v: unknown, d: string): JThrowable {
  if (v === null || v === undefined) thr("NullPointerException", `Cannot throw exception because ${q(d)} is null`);
  return v as JThrowable;
}

export function exc(name: string, args: unknown[]): JThrowable {
  const msg = args[0];
  if (msg instanceof JThrowable) return new JThrowable(name, msg.toString());
  return new JThrowable(name, msg === undefined || msg === null ? null : String(msg));
}

export function cast<T>(v: T, ctor: (new (...a: never[]) => unknown) | null, name: string): T {
  if (v === null || v === undefined || !ctor) return v;
  if (!(v instanceof ctor)) {
    const from = (v as { constructor?: { $$name?: string } }).constructor?.$$name ?? typeof v;
    thr("ClassCastException", `class ${from} cannot be cast to class ${name}`);
  }
  return v;
}

const LIB_INSTANCE: Record<string, (v: unknown) => boolean> = {
  String: (v) => typeof v === "string",
  Character: (v) => typeof v === "string" && v.length === 1,
  Integer: (v) => typeof v === "number" && Number.isInteger(v),
  Long: (v) => typeof v === "number" && Number.isInteger(v),
  Double: (v) => typeof v === "number",
  Number: (v) => typeof v === "number",
  Boolean: (v) => typeof v === "boolean",
  Object: (v) => v !== null && v !== undefined,
  List: (v) => v instanceof J.JArrayList,
  ArrayList: (v) => v instanceof J.JArrayList && !(v instanceof J.JLinkedList) && !(v instanceof J.JStack),
  LinkedList: (v) => v instanceof J.JLinkedList,
  Stack: (v) => v instanceof J.JStack,
  Map: (v) => v instanceof J.JHashMap,
  HashMap: (v) => v instanceof J.JHashMap,
  TreeMap: (v) => v instanceof J.JTreeMap,
  Set: (v) => v instanceof J.JHashSet,
  HashSet: (v) => v instanceof J.JHashSet,
  Deque: (v) => v instanceof J.JArrayDeque || v instanceof J.JLinkedList,
  Queue: (v) => v instanceof J.JArrayDeque || v instanceof J.JLinkedList || v instanceof J.JPriorityQueue,
  StringBuilder: (v) => v instanceof J.JStringBuilder,
};
export function instof(v: unknown, name: string): boolean {
  if (v === null || v === undefined) return false;
  const f = LIB_INSTANCE[name];
  if (f) return f(v);
  if (v instanceof JThrowable) return J.isa(v, [name]);
  return false;
}

export const clone = (a: JArray) => tag([...a], a.$jt ?? "Object");

// ---------------------------------------------------------------- dynamic method calls

const fnMethods: Record<string, (f: (...a: unknown[]) => unknown, args: unknown[]) => unknown> = {
  compare: (f, [a, b]) => f(a, b),
  apply: (f, a) => f(...a),
  accept: (f, a) => f(...a),
  test: (f, a) => f(...a),
  get: (f) => f(),
  run: (f) => f(),
  applyAsInt: (f, a) => f(...a),
  reversed: (f) => (a: unknown, b: unknown) => f(b, a),
  thenComparing: (f, [g]) => (a: unknown, b: unknown) => (f(a, b) as number) || cmpOf(g)(a, b),
  thenComparingInt: (f, [g]) => (a: unknown, b: unknown) => (f(a, b) as number) || J.compare((g as (x: unknown) => unknown)(a), (g as (x: unknown) => unknown)(b)),
};
const cmpOf = (g: unknown) => (typeof g === "function" && g.length === 1 ? (a: unknown, b: unknown) => J.compare((g as (x: unknown) => unknown)(a), (g as (x: unknown) => unknown)(b)) : (g as (a: unknown, b: unknown) => number));

export function call(o: unknown, name: string, args: unknown[], d: string, sig = name): unknown {
  if (o === null || o === undefined) nn(o, `invoke:${sig}`, d);
  switch (typeof o) {
    case "string": {
      const f = (S as unknown as Record<string, (...a: unknown[]) => unknown>)[name];
      if (!f) return thr("UnsupportedOperationException", `String.${name}() isn't supported by VoidDSA's Java runner.`);
      return f(o, ...args);
    }
    case "number":
      switch (name) {
        case "intValue":
          return o | 0;
        case "longValue":
          return Math.trunc(o);
        case "doubleValue":
        case "floatValue":
          return o;
        case "equals":
          return typeof args[0] === "number" && args[0] === o;
        case "compareTo":
          return J.compare(o, args[0]);
        case "hashCode":
          return J.hashCode(o);
        case "toString":
          return str(o);
        case "isNaN":
          return Number.isNaN(o);
      }
      break;
    case "boolean":
      switch (name) {
        case "booleanValue":
          return o;
        case "equals":
          return args[0] === o;
        case "compareTo":
          return J.compare(o, args[0]);
        case "hashCode":
          return J.hashCode(o);
        case "toString":
          return String(o);
      }
      break;
    case "function": {
      const m = fnMethods[name];
      if (m) return m(o as (...a: unknown[]) => unknown, args);
      return (o as (...a: unknown[]) => unknown)(...args);
    }
  }
  if (Array.isArray(o)) {
    if (name === "clone") return clone(o as JArray);
    if (name === "equals") return o === args[0];
    if (name === "hashCode") return J.hashCode(o);
    if (name === "toString") return str(o);
    if (name === "length") return thr("CompileError", "arrays use .length, not .length()");
  }
  const obj = o as Record<string, unknown>;
  const f = obj[name];
  if (typeof f === "function") return (f as (...a: unknown[]) => unknown).apply(o, args);
  switch (name) {
    case "equals":
      return o === args[0];
    case "hashCode":
      return J.hashCode(o);
    case "toString":
      return str(o);
    case "getClass": {
      const n = (o as { constructor?: { $$name?: string } }).constructor?.$$name ?? "Object";
      return { getSimpleName: () => n, getName: () => n };
    }
  }
  return thr("UnsupportedOperationException", `${name}() isn't supported by VoidDSA's Java runner.`);
}

// ---------------------------------------------------------------- static library

const rnd = new J.JRandom(7);

const parseIntStrict = (s: unknown, radix = 10): number => {
  if (s === null || s === undefined) return thr("NumberFormatException", "Cannot parse null string: null");
  const t = String(s);
  const digits = "0123456789abcdefghijklmnopqrstuvwxyz".slice(0, radix);
  const body = t.startsWith("-") || t.startsWith("+") ? t.slice(1) : t;
  if (!body.length || [...body.toLowerCase()].some((c) => !digits.includes(c))) return thr("NumberFormatException", `For input string: "${t}"${radix !== 10 ? ` under radix ${radix}` : ""}`);
  const v = parseInt(t, radix);
  if (v > 2147483647 || v < -2147483648) return thr("NumberFormatException", `For input string: "${t}"${radix !== 10 ? ` under radix ${radix}` : ""}`);
  return v;
};

const intRange = (v: number, what = "integer overflow") => (v > 2147483647 || v < -2147483648 ? thr("ArithmeticException", what) : v);

const MathLib = {
  max: Math.max,
  min: Math.min,
  abs: (x: number) => Math.abs(x),
  pow: Math.pow,
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  floor: Math.floor,
  ceil: Math.ceil,
  round: (x: number) => Math.floor(x + 0.5),
  rint: (x: number) => Math.round(x),
  random: () => rnd.nextDouble(),
  floorDiv: (a: number, b: number) => (b === 0 ? thr("ArithmeticException", "/ by zero") : Math.floor(a / b)),
  floorMod: (a: number, b: number) => (b === 0 ? thr("ArithmeticException", "/ by zero") : ((a % b) + b) % b),
  log: Math.log,
  log10: Math.log10,
  exp: Math.exp,
  hypot: Math.hypot,
  signum: Math.sign,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  atan: Math.atan,
  atan2: Math.atan2,
  toRadians: (d: number) => (d * Math.PI) / 180,
  toDegrees: (r: number) => (r * 180) / Math.PI,
  addExact: (a: number, b: number) => intRange(a + b),
  subtractExact: (a: number, b: number) => intRange(a - b),
  multiplyExact: (a: number, b: number) => intRange(a * b),
  negateExact: (a: number) => intRange(-a),
  toIntExact: (a: number) => intRange(a),
  PI: Math.PI,
  E: Math.E,
};

const IntegerLib = {
  MAX_VALUE: 2147483647,
  MIN_VALUE: -2147483648,
  parseInt: parseIntStrict,
  valueOf: (x: unknown, radix?: number) => (typeof x === "string" && x.length !== 1 ? parseIntStrict(x, radix) : typeof x === "string" ? parseIntStrict(x, radix) : x),
  toString: (i: number, radix = 10) => i.toString(radix),
  toBinaryString: (i: number) => (i >>> 0).toString(2),
  toHexString: (i: number) => (i >>> 0).toString(16),
  toOctalString: (i: number) => (i >>> 0).toString(8),
  compare: (a: number, b: number) => (a < b ? -1 : a > b ? 1 : 0),
  max: Math.max,
  min: Math.min,
  sum: (a: number, b: number) => (a + b) | 0,
  bitCount: (i: number) => {
    let n = i >>> 0;
    let c = 0;
    while (n) {
      c += n & 1;
      n >>>= 1;
    }
    return c;
  },
  signum: (i: number) => Math.sign(i),
  reverse: (i: number) => {
    let r = 0;
    for (let k = 0; k < 32; k++) r = (r << 1) | ((i >>> k) & 1);
    return r | 0;
  },
  highestOneBit: (i: number) => (i === 0 ? 0 : (1 << (31 - Math.clz32(i))) | 0),
  lowestOneBit: (i: number) => i & -i,
  numberOfTrailingZeros: (i: number) => (i === 0 ? 32 : 31 - Math.clz32(i & -i)),
  numberOfLeadingZeros: (i: number) => Math.clz32(i),
  hashCode: (i: number) => i | 0,
};

const LongLib = {
  MAX_VALUE: 9223372036854775807,
  MIN_VALUE: -9223372036854775808,
  parseLong: (s: string) => {
    if (!/^[+-]?\d+$/.test(String(s))) thr("NumberFormatException", `For input string: "${s}"`);
    return Number(s);
  },
  valueOf: (x: unknown) => (typeof x === "string" ? LongLib.parseLong(x) : x),
  toString: (i: number) => String(i),
  compare: IntegerLib.compare,
  max: Math.max,
  min: Math.min,
  sum: (a: number, b: number) => a + b,
  hashCode: (i: number) => J.hashCode(i),
};

const DoubleLib = {
  MAX_VALUE: Number.MAX_VALUE,
  MIN_VALUE: Number.MIN_VALUE,
  POSITIVE_INFINITY: Infinity,
  NEGATIVE_INFINITY: -Infinity,
  NaN: NaN,
  parseDouble: (s: string) => {
    const v = Number(String(s).trim());
    if (String(s).trim() === "" || Number.isNaN(v)) thr("NumberFormatException", `For input string: "${s}"`);
    return v;
  },
  valueOf: (x: unknown) => (typeof x === "string" ? DoubleLib.parseDouble(x) : x),
  toString: (d: number) => J.numStr(d, true),
  compare: IntegerLib.compare,
  isNaN: Number.isNaN,
  isInfinite: (d: number) => d === Infinity || d === -Infinity,
  max: Math.max,
  min: Math.min,
  sum: (a: number, b: number) => a + b,
};

const isLetter = (c: string) => /\p{L}/u.test(c);
const CharacterLib = {
  MIN_VALUE: "\u0000",
  MAX_VALUE: "\uffff",
  isDigit: (c: string) => /\p{Nd}/u.test(c),
  isLetter,
  isLetterOrDigit: (c: string) => /[\p{L}\p{Nd}]/u.test(c),
  isAlphabetic: (c: string | number) => isLetter(typeof c === "number" ? String.fromCharCode(c) : c),
  isUpperCase: (c: string) => /\p{Lu}/u.test(c),
  isLowerCase: (c: string) => /\p{Ll}/u.test(c),
  isWhitespace: (c: string) => /[\t\n\u000b\f\r\u001c-\u001f ]/.test(c) || (/\s/.test(c) && c !== "\u00a0"),
  isSpaceChar: (c: string) => /\p{Zs}/u.test(c),
  toUpperCase: (c: string | number) => (typeof c === "number" ? String.fromCharCode(c).toUpperCase().charCodeAt(0) : c.toUpperCase().length === 1 ? c.toUpperCase() : c),
  toLowerCase: (c: string | number) => (typeof c === "number" ? String.fromCharCode(c).toLowerCase().charCodeAt(0) : c.toLowerCase()),
  getNumericValue: (c: string) => {
    if (/[0-9]/.test(c)) return c.charCodeAt(0) - 48;
    if (/[a-z]/i.test(c)) return c.toLowerCase().charCodeAt(0) - 87;
    return -1;
  },
  digit: (c: string, radix: number) => {
    const v = CharacterLib.getNumericValue(c);
    return v >= 0 && v < radix ? v : -1;
  },
  forDigit: (d: number, radix: number) => (d >= 0 && d < radix ? d.toString(radix) : "\u0000"),
  valueOf: (c: string) => c,
  toString: (c: string) => c,
  compare: (a: string, b: string) => a.charCodeAt(0) - b.charCodeAt(0),
  isDefined: () => true,
  hashCode: (c: string) => c.charCodeAt(0),
};

const BooleanLib = {
  TRUE: true,
  FALSE: false,
  parseBoolean: (s: string) => String(s).toLowerCase() === "true",
  valueOf: (x: unknown) => (typeof x === "string" ? x.toLowerCase() === "true" : x),
  toString: (b: boolean) => String(b),
  compare: (a: boolean, b: boolean) => J.compare(a, b),
  logicalAnd: (a: boolean, b: boolean) => a && b,
  logicalOr: (a: boolean, b: boolean) => a || b,
  logicalXor: (a: boolean, b: boolean) => a !== b,
};

const charArray = (v: unknown) => Array.isArray(v) && (v as JArray).$jt === "char";
const StringLib = {
  valueOf: (v: unknown, type = "", offset?: number, count?: number) =>
    charArray(v) ? (offset !== undefined ? (v as string[]).slice(offset, offset + (count ?? 0)).join("") : (v as string[]).join("")) : str(v, type),
  copyValueOf: (v: string[]) => v.join(""),
  join: (delim: string, ...items: unknown[]) => {
    const list = items.length === 1 && items[0] !== null && typeof items[0] === "object" ? [...J.iter(items[0])] : items;
    return list.map((x) => str(x)).join(delim);
  },
  format: (fmt: string, ...args: unknown[]) => J.format(fmt, args),
  CASE_INSENSITIVE_ORDER: (a: string, b: string) => J.compare(a.toLowerCase(), b.toLowerCase()),
};

const rangeCheck = (n: number, from: number, to: number) => {
  if (from > to) thr("IllegalArgumentException", `fromIndex(${from}) > toIndex(${to})`);
  if (from < 0) thr("ArrayIndexOutOfBoundsException", `Array index out of range: ${from}`);
  if (to > n) thr("ArrayIndexOutOfBoundsException", `Array index out of range: ${to}`);
};

const NUMERIC = new Set(["int", "long", "double", "float", "short", "byte", "char"]);
const arrayStr = (a: JArray | null): string => {
  if (a === null || a === undefined) return "null";
  const dbl = a.$jt === "double" || a.$jt === "float";
  return `[${a.map((x) => (typeof x === "number" ? J.numStr(x, dbl) : str(x))).join(", ")}]`;
};
const deepStr = (a: unknown): string => (Array.isArray(a) ? `[${(a as JArray).map((x) => (Array.isArray(x) ? deepStr(x) : typeof x === "number" ? J.numStr(x, (a as JArray).$jt === "double") : str(x))).join(", ")}]` : str(a));

const ArraysLib = {
  sort: (a: JArray, ...rest: unknown[]) => {
    nn(a, "invoke:Arrays.sort", "array");
    let from = 0;
    let to = a.length;
    let cmp: J.Cmp = null;
    if (typeof rest[0] === "number") {
      from = rest[0] as number;
      to = rest[1] as number;
      cmp = (rest[2] as J.Cmp) ?? null;
    } else cmp = (rest[0] as J.Cmp) ?? null;
    rangeCheck(a.length, from, to);
    const part = a.slice(from, to);
    if (NUMERIC.has(a.$jt ?? "") && !cmp) part.sort((x, y) => (a.$jt === "char" ? (x as string).charCodeAt(0) - (y as string).charCodeAt(0) : (x as number) - (y as number)));
    else {
      const c = cmp ? (x: unknown, y: unknown) => Number(call(cmp, "compare", [x, y], "comparator")) : J.compare;
      const idx = part.map((v, i) => [v, i] as const).sort((x, y) => c(x[0], y[0]) || x[1] - y[1]);
      idx.forEach(([v], i) => (part[i] = v));
    }
    for (let i = from; i < to; i++) a[i] = part[i - from];
  },
  fill: (a: JArray, ...rest: unknown[]) => {
    if (rest.length === 3) {
      rangeCheck(a.length, rest[0] as number, rest[1] as number);
      for (let i = rest[0] as number; i < (rest[1] as number); i++) a[i] = rest[2];
    } else a.fill(rest[0]);
  },
  toString: arrayStr,
  deepToString: deepStr,
  asList: (...items: unknown[]) => new J.JFixedList(items.length === 1 && Array.isArray(items[0]) && !NUMERIC.has((items[0] as JArray).$jt ?? "") ? (items[0] as unknown[]) : items, "fixed"),
  copyOf: (a: JArray, n: number) => {
    if (n < 0) thr("NegativeArraySizeException", String(n));
    const out = tag(a.slice(0, n), a.$jt ?? "Object") as JArray;
    for (let i = a.length; i < n; i++) out[i] = J.defaultOf(a.$jt ?? "");
    return out;
  },
  copyOfRange: (a: JArray, from: number, to: number) => {
    if (from < 0 || from > a.length) thr("ArrayIndexOutOfBoundsException", `Array index out of range: ${from}`);
    if (from > to) thr("IllegalArgumentException", `${from} > ${to}`);
    const out = tag(a.slice(from, to), a.$jt ?? "Object") as JArray;
    for (let i = out.length; i < to - from; i++) out[i] = J.defaultOf(a.$jt ?? "");
    return out;
  },
  equals: (a: JArray | null, b: JArray | null) => a === b || (!!a && !!b && a.length === b.length && a.every((x, i) => J.equals(x, b[i]))),
  deepEquals: (a: unknown, b: unknown): boolean => (Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((x, i) => ArraysLib.deepEquals(x, b[i])) : J.equals(a, b)),
  hashCode: (a: JArray | null) => {
    if (!a) return 0;
    let h = 1;
    for (const x of a) h = (Math.imul(31, h) + J.hashCode(x)) | 0;
    return h;
  },
  binarySearch: (a: JArray, key: unknown) => {
    let lo = 0;
    let hi = a.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      const c = J.compare(a[mid], key);
      if (c < 0) lo = mid + 1;
      else if (c > 0) hi = mid - 1;
      else return mid;
    }
    return -(lo + 1);
  },
  stream: () => thr("UnsupportedOperationException", "Streams aren't supported by VoidDSA's Java runner."),
};

const listOf = (l: unknown) => nn(l, "invoke:Collections", "list") as J.JArrayList;
const CollectionsLib = {
  sort: (l: J.JArrayList, c: J.Cmp = null) => listOf(l).sort(c),
  reverse: (l: J.JArrayList) => {
    listOf(l).a.reverse();
    l.modCount++;
  },
  swap: (l: J.JArrayList, i: number, j: number) => {
    const t = l.get(i);
    l.set(i, l.get(j));
    l.set(j, t);
  },
  max: (c: unknown, cmp: J.Cmp = null) => {
    const items = [...J.iter(c)];
    if (!items.length) thr("NoSuchElementException");
    const f = cmp ? (a: unknown, b: unknown) => Number(call(cmp, "compare", [a, b], "comparator")) : J.compare;
    return items.reduce((m, x) => (f(x, m) > 0 ? x : m));
  },
  min: (c: unknown, cmp: J.Cmp = null) => {
    const items = [...J.iter(c)];
    if (!items.length) thr("NoSuchElementException");
    const f = cmp ? (a: unknown, b: unknown) => Number(call(cmp, "compare", [a, b], "comparator")) : J.compare;
    return items.reduce((m, x) => (f(x, m) < 0 ? x : m));
  },
  frequency: (c: unknown, o: unknown) => [...J.iter(c)].filter((x) => J.equals(x, o)).length,
  shuffle: (l: J.JArrayList) => {
    for (let i = l.a.length - 1; i > 0; i--) {
      const j = rnd.nextInt(i + 1);
      [l.a[i], l.a[j]] = [l.a[j], l.a[i]];
    }
  },
  unmodifiableList: (l: J.JArrayList) => new J.JFixedList([...l.a], "immutable"),
  unmodifiableSet: (s: unknown) => s,
  unmodifiableMap: (m: unknown) => m,
  emptyList: () => new J.JFixedList([], "immutable"),
  emptyMap: () => new J.JHashMap(),
  emptySet: () => new J.JHashSet(),
  singletonList: (x: unknown) => new J.JFixedList([x], "immutable"),
  reverseOrder: (c: J.Cmp = null) => (c ? (a: unknown, b: unknown) => Number(call(c, "compare", [b, a], "comparator")) : (a: unknown, b: unknown) => J.compare(b, a)),
  nCopies: (n: number, x: unknown) => new J.JFixedList(Array.from({ length: n }, () => x), "immutable"),
  addAll: (c: { add: (x: unknown) => boolean }, ...items: unknown[]) => items.reduce<boolean>((ch, x) => c.add(x) || ch, false),
  fill: (l: J.JArrayList, v: unknown) => l.a.fill(v),
};

const SystemLib = {
  currentTimeMillis: () => Date.now(),
  nanoTime: () => Math.round(performance.now() * 1e6),
  arraycopy: (src: JArray, sp: number, dst: JArray, dp: number, n: number) => {
    nn(src, "invoke:System.arraycopy", "src");
    nn(dst, "invoke:System.arraycopy", "dest");
    if (n < 0 || sp < 0 || dp < 0 || sp + n > src.length || dp + n > dst.length)
      thr("ArrayIndexOutOfBoundsException", `arraycopy: last ${sp + n > src.length ? "source" : "destination"} index ${sp + n > src.length ? sp + n : dp + n} out of bounds for length ${sp + n > src.length ? src.length : dst.length}`);
    const part = src.slice(sp, sp + n);
    for (let i = 0; i < n; i++) dst[dp + i] = part[i];
  },
  exit: (code: number) => {
    throw new SystemExit(code);
  },
  identityHashCode: (o: unknown) => J.hashCode(o),
  lineSeparator: () => "\n",
  out: J.out,
  err: J.out,
};

export class SystemExit extends Error {
  constructor(public readonly code: number) {
    super(`System.exit(${code})`);
  }
}

const ObjectsLib = {
  equals: (a: unknown, b: unknown) => (a === null || a === undefined ? b === null || b === undefined : J.equals(a, b)),
  hash: (...values: unknown[]) => ArraysLib.hashCode(values),
  hashCode: (o: unknown) => (o === null ? 0 : J.hashCode(o)),
  isNull: (o: unknown) => o === null,
  nonNull: (o: unknown) => o !== null,
  requireNonNull: (o: unknown, msg?: string) => (o === null || o === undefined ? thr("NullPointerException", msg ?? null) : o),
  toString: (o: unknown, d?: string) => (o === null && d !== undefined ? d : str(o)),
};

const ListLib = { of: (...items: unknown[]) => new J.JFixedList(items, "immutable"), copyOf: (c: unknown) => new J.JFixedList([...J.iter(c)], "immutable") };
const SetLib = {
  of: (...items: unknown[]) => {
    const s = new J.JLinkedHashSet();
    for (const x of items) if (!s.add(x)) thr("IllegalArgumentException", `duplicate element: ${str(x)}`);
    return s;
  },
  copyOf: (c: unknown) => new J.JLinkedHashSet(c),
};
const MapLib = {
  of: (...kv: unknown[]) => {
    const m = new J.JLinkedHashMap();
    for (let i = 0; i + 1 < kv.length; i += 2) m.put(kv[i], kv[i + 1]);
    return m;
  },
  entry: (k: unknown, v: unknown) => new J.JEntry({ key: k, value: v, hash: 0, seq: 0 }),
};

const ComparatorLib = {
  naturalOrder: () => J.compare,
  reverseOrder: () => (a: unknown, b: unknown) => J.compare(b, a),
  comparingInt: (f: (x: unknown) => number) => (a: unknown, b: unknown) => J.compare(f(a), f(b)),
  comparingLong: (f: (x: unknown) => number) => (a: unknown, b: unknown) => J.compare(f(a), f(b)),
  comparingDouble: (f: (x: unknown) => number) => (a: unknown, b: unknown) => J.compare(f(a), f(b)),
  comparing: (f: (x: unknown) => unknown, c?: J.Cmp) => (a: unknown, b: unknown) => (c ? Number(call(c, "compare", [f(a), f(b)], "comparator")) : J.compare(f(a), f(b))),
};

export const L: Record<string, Record<string, unknown>> = {
  Math: MathLib,
  Integer: IntegerLib,
  Long: LongLib,
  Double: DoubleLib,
  Float: DoubleLib,
  Short: { MAX_VALUE: 32767, MIN_VALUE: -32768, parseShort: parseIntStrict },
  Byte: { MAX_VALUE: 127, MIN_VALUE: -128, parseByte: parseIntStrict },
  Character: CharacterLib,
  Boolean: BooleanLib,
  String: StringLib,
  Arrays: ArraysLib,
  Collections: CollectionsLib,
  System: SystemLib,
  Objects: ObjectsLib,
  List: ListLib,
  Set: SetLib,
  Map: MapLib,
  Comparator: ComparatorLib,
};

/** Constructors for `new X(...)` of library classes. */
export const NEW: Record<string, (...args: unknown[]) => unknown> = {
  ArrayList: (a) => new J.JArrayList(a),
  LinkedList: (a) => new J.JLinkedList(a),
  Vector: (a) => new J.JArrayList(a),
  Stack: () => new J.JStack(),
  ArrayDeque: (a) => new J.JArrayDeque(a),
  PriorityQueue: (a, b) => new J.JPriorityQueue(a, b),
  HashMap: (a) => new J.JHashMap(a),
  LinkedHashMap: (a) => new J.JLinkedHashMap(a),
  TreeMap: (a) => new J.JTreeMap(a),
  HashSet: (a) => new J.JHashSet(a),
  LinkedHashSet: (a) => new J.JLinkedHashSet(a),
  TreeSet: (a) => new J.JTreeSet(a),
  StringBuilder: (a) => new J.JStringBuilder(a),
  StringBuffer: (a) => new J.JStringBuilder(a),
  Random: (seed) => new J.JRandom(seed as number | undefined),
  Object: () => new J.JObject(),
  String: (a, off, count) =>
    a === undefined ? "" : charArray(a) ? (off !== undefined ? (a as string[]).slice(off as number, (off as number) + (count as number)).join("") : (a as string[]).join("")) : a instanceof J.JStringBuilder ? a.s : String(a),
  Integer: (a) => (typeof a === "string" ? parseIntStrict(a) : a),
  Scanner: () => thr("UnsupportedOperationException", "Reading input with Scanner isn't supported here: your function gets its input as arguments."),
};

/** Numbers from values of unknown static type (a char arrives as a 1-character string). */
export const num = (v: unknown): number => (typeof v === "string" && v.length === 1 ? v.charCodeAt(0) : (v as number));
/** Division when the static type is unknown (lambda parameters): integer division for whole numbers. */
export const dyndiv = (a: number, b: number) => (Number.isInteger(a) && Number.isInteger(b) ? J.ldiv(a, b) : a / b);

/** Everything compiled code reaches through $$rt. */
export const RT = {
  J,
  L,
  NEW,
  nn,
  ag,
  as,
  au,
  fu,
  u,
  thrw,
  exc,
  cast,
  instof,
  clone,
  call,
  num,
  dyndiv,
  str: J.str,
  ord: J.ord,
  chr: J.chr,
  idiv: J.idiv,
  imod: J.imod,
  ldiv: J.ldiv,
  lmod: J.lmod,
  d2i: J.d2i,
  d2l: J.d2l,
  l2i: J.l2i,
  lop: J.lop,
  iter: J.iter,
  isa: J.isa,
  jex: J.jex,
  tag: J.tag,
  newArray: J.newArray,
};
