/**
 * The Java runtime library compiled code runs against.
 *
 * Representation: int/long/double → JS number, char → 1-character string,
 * boolean → boolean, String → string, arrays → JS arrays tagged with their
 * element type ($jt), objects → JS class instances. Collections below copy the
 * behaviour learners can observe in real Java: HashMap/HashSet iteration order
 * (hash buckets), PriorityQueue's array layout, ArrayDeque.push adding to the
 * front, and the exceptions (with Java's messages) thrown on misuse.
 */
import { StepLimitError } from "../types";
import { EXCEPTIONS, exceptionIsA } from "./types";

// ---------------------------------------------------------------- exceptions

export class JThrowable extends Error {
  constructor(
    public readonly jname: string,
    message: string | null = null,
  ) {
    super(message ?? "");
    this.jmessage = message;
  }
  jmessage: string | null;
  getMessage() {
    return this.jmessage;
  }
  override toString() {
    return this.jmessage === null ? `java.lang.${this.jname}` : `${qualified(this.jname)}: ${this.jmessage}`;
  }
  printStackTrace() {
    out.err(this.toString());
  }
  getClass() {
    return { getSimpleName: () => this.jname, getName: () => qualified(this.jname) };
  }
}

const UTIL_EXC = new Set(["NoSuchElementException", "ConcurrentModificationException", "EmptyStackException", "InputMismatchException"]);
const qualified = (n: string) => (UTIL_EXC.has(n) ? `java.util.${n}` : `java.lang.${n}`);

export const thr = (name: string, message: string | null = null): never => {
  throw new JThrowable(name, message);
};

/** Converts anything thrown inside user code into a Java throwable (or rethrows control errors). */
export function jex(e: unknown): JThrowable {
  if (e instanceof JThrowable) return e;
  if (e instanceof StepLimitError) throw e;
  if (e instanceof RangeError && /call stack/i.test(e.message)) return new JThrowable("StackOverflowError");
  if (e instanceof Error && e.name === "StackOverflowError") return new JThrowable("StackOverflowError");
  throw e; // an internal bug: let it surface
}

export const isa = (e: JThrowable, names: readonly string[]) => names.some((n) => exceptionIsA(e.jname, n));
export const knownException = (n: string) => n in EXCEPTIONS;

// ---------------------------------------------------------------- output

let buffer = "";
export const out = {
  reset() {
    buffer = "";
  },
  get text() {
    return buffer;
  },
  print(s: string) {
    if (buffer.length < 100_000) buffer += s;
  },
  println(s = "") {
    out.print(s + "\n");
  },
  printf(fmt: string, args: unknown[]) {
    out.print(format(fmt, args));
    return out;
  },
  format(fmt: string, args: unknown[]) {
    return out.printf(fmt, args);
  },
  err(s: string) {
    out.print(s + "\n");
  },
  flush() {},
};

// ---------------------------------------------------------------- values

export type JArray = unknown[] & { $jt?: string };

export const tag = <T extends unknown[]>(a: T, elem: string): T => {
  Object.defineProperty(a, "$jt", { value: elem, enumerable: false, writable: true });
  return a;
};

const DEFAULTS: Record<string, unknown> = { int: 0, long: 0, double: 0, float: 0, short: 0, byte: 0, char: "\u0000", boolean: false };
export const defaultOf = (t: string) => (t in DEFAULTS ? DEFAULTS[t] : null);

/** new int[3][4] → newArray("int", [3, 4], 2) */
export function newArray(elem: string, sizes: number[], dims: number): JArray {
  const [n, ...rest] = sizes;
  if (n === undefined) return null as unknown as JArray;
  if (n < 0) thr("NegativeArraySizeException", String(n));
  const inner = elem + "[]".repeat(dims - 1);
  const a = tag(new Array(n), inner) as JArray;
  for (let i = 0; i < n; i++) a[i] = dims > 1 ? (rest.length ? newArray(elem, rest, dims - 1) : null) : defaultOf(elem);
  return a;
}

export const ord = (c: string): number => (typeof c === "string" ? c.charCodeAt(0) : (c as number));
export const chr = (n: number): string => String.fromCharCode(((n % 65536) + 65536) % 65536);

export function idiv(a: number, b: number): number {
  if (b === 0) thr("ArithmeticException", "/ by zero");
  return (a / b) | 0;
}
export function imod(a: number, b: number): number {
  if (b === 0) thr("ArithmeticException", "/ by zero");
  return a % b | 0;
}
export function ldiv(a: number, b: number): number {
  if (b === 0) thr("ArithmeticException", "/ by zero");
  return Math.trunc(a / b);
}
export function lmod(a: number, b: number): number {
  if (b === 0) thr("ArithmeticException", "/ by zero");
  return a % b;
}
/** (int) of a double: truncates, NaN → 0, saturates at the int range. */
export const d2i = (x: number) => (Number.isNaN(x) ? 0 : x >= 2147483647 ? 2147483647 : x <= -2147483648 ? -2147483648 : Math.trunc(x) | 0);
export const d2l = (x: number) => (Number.isNaN(x) ? 0 : Math.trunc(x));
export const l2i = (x: number) => Number(BigInt.asIntN(32, BigInt(Math.trunc(x))));
const big = (x: number) => BigInt.asIntN(64, BigInt(Math.trunc(x)));
export const lop = {
  and: (a: number, b: number) => Number(BigInt.asIntN(64, big(a) & big(b))),
  or: (a: number, b: number) => Number(BigInt.asIntN(64, big(a) | big(b))),
  xor: (a: number, b: number) => Number(BigInt.asIntN(64, big(a) ^ big(b))),
  shl: (a: number, b: number) => Number(BigInt.asIntN(64, big(a) << BigInt(b & 63))),
  shr: (a: number, b: number) => Number(BigInt.asIntN(64, big(a) >> BigInt(b & 63))),
  ushr: (a: number, b: number) => Number(BigInt.asIntN(64, BigInt.asUintN(64, big(a)) >> BigInt(b & 63))),
  not: (a: number) => Number(BigInt.asIntN(64, ~big(a))),
};

/** Java string conversion ("" + x). The static type helps print 5.0 for doubles. */
export function str(v: unknown, type = ""): string {
  if (v === null || v === undefined) return "null";
  if (typeof v === "string") return v;
  if (typeof v === "boolean") return String(v);
  if (typeof v === "number") return type === "float" || type === "Float" ? floatStr(v) : numStr(v, type === "double" || type === "Double");
  if (typeof v === "function") return "Lambda$1@1b6d3586";
  if (Array.isArray(v)) return arrayIdentity(v as JArray);
  const o = v as { toString?: () => unknown; constructor?: { $$name?: string } };
  if (o.constructor?.$$name && o.toString === Object.prototype.toString) return `${o.constructor.$$name}@${(hashCode(o) >>> 0).toString(16)}`;
  if (typeof o.toString === "function") return String(o.toString());
  return String(v);
}

/** Float.toString: the shortest decimal that reads back as the same 32-bit float. */
export function floatStr(v: number): string {
  const f = Math.fround(v);
  if (!Number.isFinite(f)) return numStr(f, true);
  for (let p = 1; p <= 9; p++) {
    const t = Number(f.toPrecision(p));
    if (Math.fround(t) === f) return numStr(t, true);
  }
  return numStr(f, true);
}

export function numStr(v: number, isDouble: boolean): string {
  if (!isDouble && Number.isInteger(v)) {
    // longs beyond 2^53 can't be exact in JavaScript; print the two famous ones correctly.
    if (v >= 9223372036854775807) return "9223372036854775807";
    if (v <= -9223372036854775808) return "-9223372036854775808";
    return Number.isSafeInteger(v) ? String(v) : BigInt(v).toString();
  }
  if (Number.isNaN(v)) return "NaN";
  if (v === Infinity) return "Infinity";
  if (v === -Infinity) return "-Infinity";
  if (Number.isInteger(v) && Math.abs(v) < 1e7) return v.toFixed(1);
  const a = Math.abs(v);
  if (a >= 1e-3 && a < 1e7) return String(v);
  // Java uses 1.0E10 style
  const [m, e] = v.toExponential().split("e");
  const mant = m!.includes(".") ? m! : `${m}.0`;
  return `${mant}E${Number(e)}`;
}

const arrayCodes: Record<string, string> = { int: "[I", long: "[J", double: "[D", float: "[F", char: "[C", boolean: "[Z", byte: "[B", short: "[S" };
function arrayIdentity(a: JArray): string {
  const t = a.$jt ?? "Object";
  const code = arrayCodes[t] ?? `[L${t.startsWith("String") ? "java.lang.String" : t};`;
  return `${code}@${(hashCode(a) >>> 0).toString(16)}`;
}

// ---------------------------------------------------------------- equality, hashing, ordering

let identitySeed = 0x1b6d3586;
const identity = new WeakMap<object, number>();
function identityHash(o: object): number {
  let h = identity.get(o);
  if (h === undefined) {
    identitySeed = (Math.imul(identitySeed, 1103515245) + 12345) | 0;
    h = (identitySeed >>> 1) & 0x7fffffff;
    identity.set(o, h);
  }
  return h;
}

export function stringHash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return h;
}

export function hashCode(v: unknown): number {
  if (v === null || v === undefined) return 0;
  if (typeof v === "string") return v.length === 1 ? v.charCodeAt(0) : stringHash(v); // Character or String
  if (typeof v === "boolean") return v ? 1231 : 1237;
  if (typeof v === "number") {
    if (Number.isInteger(v)) {
      if (v >= -2147483648 && v <= 2147483647) return v | 0;
      const b = big(v);
      return Number(BigInt.asIntN(32, b ^ (b >> 32n)));
    }
    const buf = new DataView(new ArrayBuffer(8));
    buf.setFloat64(0, v);
    return (buf.getInt32(0) ^ buf.getInt32(4)) | 0;
  }
  if (typeof v === "object") {
    const o = v as { hashCode?: () => number };
    if (!Array.isArray(v) && typeof o.hashCode === "function" && o.hashCode !== JObject.prototype.hashCode) return o.hashCode() | 0;
    return identityHash(v as object);
  }
  return 0;
}

export function equals(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a === null || b === null || a === undefined || b === undefined) return false;
  if (typeof a === "object" && !Array.isArray(a)) {
    const o = a as { equals?: (x: unknown) => boolean };
    if (typeof o.equals === "function") return Boolean(o.equals(b));
  }
  if (typeof a === "number" && typeof b === "number") return a === b;
  return false;
}

/** Natural ordering (Comparable.compareTo). */
export function compare(a: unknown, b: unknown): number {
  if (a === null || b === null || a === undefined || b === undefined) thr("NullPointerException");
  if (typeof a === "number" && typeof b === "number") return a < b ? -1 : a > b ? 1 : 0;
  if (typeof a === "string" && typeof b === "string") {
    const n = Math.min(a.length, b.length);
    for (let i = 0; i < n; i++) if (a.charCodeAt(i) !== b.charCodeAt(i)) return a.charCodeAt(i) - b.charCodeAt(i);
    return a.length - b.length;
  }
  if (typeof a === "boolean" && typeof b === "boolean") return a === b ? 0 : a ? 1 : -1;
  const o = a as { compareTo?: (x: unknown) => number; constructor?: { $$name?: string } };
  if (typeof o.compareTo === "function") return o.compareTo(b);
  const name = o.constructor?.$$name ?? (Array.isArray(a) ? "[I" : "Object");
  return thr("ClassCastException", `class ${name} cannot be cast to class java.lang.Comparable`);
}

export type Cmp = ((a: unknown, b: unknown) => number) | null;
const cmpFn = (c: Cmp) => (c ? (a: unknown, b: unknown) => callComparator(c, a, b) : compare);
function callComparator(c: unknown, a: unknown, b: unknown): number {
  if (typeof c === "function") return Number(c(a, b));
  const o = c as { compare?: (x: unknown, y: unknown) => number };
  if (o && typeof o.compare === "function") return o.compare(a, b);
  return thr("ClassCastException", "not a Comparator");
}

/** Java's stable merge sort (TimSort is stable too; results match). */
function stableSort<T>(arr: T[], c: (a: T, b: T) => number) {
  const sorted = arr.map((v, i) => [v, i] as const).sort((x, y) => c(x[0], y[0]) || x[1] - y[1]);
  for (let i = 0; i < arr.length; i++) arr[i] = sorted[i]![0];
}

// ---------------------------------------------------------------- base classes

export class JObject {
  equals(o: unknown) {
    return this === o;
  }
  hashCode() {
    return identityHash(this);
  }
  toString() {
    return `java.lang.Object@${(hashCode(this) >>> 0).toString(16)}`;
  }
}

abstract class JCollection {
  abstract $kind: "list" | "set" | "deque" | "pq";
  abstract $cls: string;
  modCount = 0;
  abstract $items(): unknown[];
  abstract size(): number;
  isEmpty() {
    return this.size() === 0;
  }
  contains(o: unknown) {
    return this.$items().some((x) => equals(x, o));
  }
  containsAll(c: Iterable<unknown>) {
    for (const x of iter(c)) if (!this.contains(x)) return false;
    return true;
  }
  toString() {
    return `[${this.$items().map((x) => (x === this ? "(this Collection)" : str(x))).join(", ")}]`;
  }
  /** Structural modification counter (for ConcurrentModificationException). */
  $mod(): number {
    return this.modCount;
  }
  [Symbol.iterator](): Iterator<unknown> {
    const items = this.$items();
    const mod = this.$mod();
    let i = 0;
    return {
      next: () => {
        if (this.$mod() !== mod) thr("ConcurrentModificationException");
        return i < items.length ? { value: items[i++], done: false } : { value: undefined, done: true };
      },
    };
  }
  iterator() {
    return new JIterator(this);
  }
  forEach(f: (x: unknown) => void) {
    for (const x of this.$items()) f(x);
  }
  stream() {
    return thr("UnsupportedOperationException", "Streams aren't supported by VoidDSA's Java runner.");
  }
  toArray() {
    return tag([...this.$items()], "Object");
  }
  hashCode() {
    let h = 1;
    for (const x of this.$items()) h = (Math.imul(31, h) + hashCode(x)) | 0;
    return h;
  }
}

class JIterator {
  private items: unknown[];
  private i = 0;
  private mod: number;
  constructor(private c: JCollection) {
    this.items = [...c.$items()];
    this.mod = c.$mod();
  }
  hasNext() {
    return this.i < this.items.length;
  }
  next() {
    if (this.c.$mod() !== this.mod) thr("ConcurrentModificationException");
    if (this.i >= this.items.length) thr("NoSuchElementException");
    return this.items[this.i++];
  }
  remove() {
    if (this.i === 0) thr("IllegalStateException");
    const v = this.items[this.i - 1];
    const c = this.c as unknown as { remove: (x: unknown) => unknown; removeAt?: (i: number) => unknown };
    if (typeof c.removeAt === "function") c.removeAt(this.i - 1);
    else c.remove(v);
    this.items.splice(this.i - 1, 1);
    this.i--;
    this.mod = this.c.$mod();
  }
}

const checkIndex = (i: number, n: number) => {
  if (i < 0 || i >= n) thr("IndexOutOfBoundsException", `Index ${i} out of bounds for length ${n}`);
};

export class JArrayList extends JCollection {
  $kind = "list" as const;
  $cls = "ArrayList";
  a: unknown[] = [];
  constructor(init?: unknown) {
    super();
    if (init !== undefined && typeof init !== "number" && init !== null) this.a = [...iter(init)];
  }
  $items() {
    return this.a;
  }
  size() {
    return this.a.length;
  }
  get(i: number) {
    checkIndex(i, this.a.length);
    return this.a[i];
  }
  set(i: number, v: unknown) {
    checkIndex(i, this.a.length);
    const old = this.a[i];
    this.a[i] = v;
    return old;
  }
  add(i: unknown, v?: unknown) {
    this.modCount++;
    if (arguments.length === 2) {
      const k = i as number;
      if (k < 0 || k > this.a.length) thr("IndexOutOfBoundsException", `Index: ${k}, Size: ${this.a.length}`);
      this.a.splice(k, 0, v);
      return undefined;
    }
    this.a.push(i);
    return true;
  }
  addAll(i: unknown, c?: unknown) {
    this.modCount++;
    if (c !== undefined) {
      this.a.splice(i as number, 0, ...iter(c));
      return true;
    }
    const items = [...iter(i)];
    this.a.push(...items);
    return items.length > 0;
  }
  /** remove(int index) */
  removeAt(i: number) {
    checkIndex(i, this.a.length);
    this.modCount++;
    return this.a.splice(i, 1)[0];
  }
  /** remove(Object o) */
  remove(o?: unknown) {
    if (arguments.length === 0) return this.removeFirst();
    const k = this.a.findIndex((x) => equals(x, o));
    if (k < 0) return false;
    this.modCount++;
    this.a.splice(k, 1);
    return true;
  }
  removeAll(c: unknown) {
    const other = [...iter(c)];
    const before = this.a.length;
    this.a = this.a.filter((x) => !other.some((y) => equals(x, y)));
    if (before !== this.a.length) this.modCount++;
    return before !== this.a.length;
  }
  retainAll(c: unknown) {
    const other = [...iter(c)];
    const before = this.a.length;
    this.a = this.a.filter((x) => other.some((y) => equals(x, y)));
    if (before !== this.a.length) this.modCount++;
    return before !== this.a.length;
  }
  removeIf(f: (x: unknown) => boolean) {
    const before = this.a.length;
    this.a = this.a.filter((x) => !f(x));
    if (before !== this.a.length) this.modCount++;
    return before !== this.a.length;
  }
  indexOf(o: unknown) {
    return this.a.findIndex((x) => equals(x, o));
  }
  lastIndexOf(o: unknown) {
    for (let i = this.a.length - 1; i >= 0; i--) if (equals(this.a[i], o)) return i;
    return -1;
  }
  clear() {
    this.modCount++;
    this.a = [];
  }
  sort(c: Cmp) {
    this.modCount++;
    stableSort(this.a, cmpFn(c));
  }
  subList(from: number, to: number) {
    if (from < 0 || to > this.a.length || from > to) thr("IndexOutOfBoundsException", `fromIndex: ${from}, toIndex: ${to}, size: ${this.a.length}`);
    const l = new JArrayList();
    l.a = this.a.slice(from, to);
    return l;
  }
  getFirst() {
    if (!this.a.length) thr("NoSuchElementException");
    return this.a[0];
  }
  getLast() {
    if (!this.a.length) thr("NoSuchElementException");
    return this.a[this.a.length - 1];
  }
  removeFirst() {
    if (!this.a.length) thr("NoSuchElementException");
    this.modCount++;
    return this.a.shift();
  }
  removeLast() {
    if (!this.a.length) thr("NoSuchElementException");
    this.modCount++;
    return this.a.pop();
  }
  addFirst(v: unknown) {
    this.modCount++;
    this.a.unshift(v);
  }
  addLast(v: unknown) {
    this.modCount++;
    this.a.push(v);
  }
  reversed() {
    const l = new JArrayList();
    l.a = [...this.a].reverse();
    return l;
  }
  equals(o: unknown) {
    if (!(o instanceof JCollection) || (o.$kind !== "list" && o.$kind !== "deque")) return false;
    const b = o.$items();
    return b.length === this.a.length && this.a.every((x, i) => equals(x, b[i]));
  }
  override hashCode() {
    return super.hashCode();
  }
}

/** Immutable lists from List.of / Arrays.asList (fixed size). */
export class JFixedList extends JArrayList {
  constructor(items: unknown[], private readonly mode: "immutable" | "fixed") {
    super();
    this.a = items;
    this.$cls = mode === "fixed" ? "Arrays$ArrayList" : "ImmutableCollections.ListN";
  }
  private deny(): never {
    return thr("UnsupportedOperationException", null);
  }
  override add() {
    return this.deny();
  }
  override removeAt() {
    return this.deny();
  }
  override remove() {
    return this.deny();
  }
  override clear() {
    this.deny();
  }
  override set(i: number, v: unknown) {
    if (this.mode === "immutable") this.deny();
    return super.set(i, v);
  }
  override sort(c: Cmp) {
    if (this.mode === "immutable") this.deny();
    super.sort(c);
  }
}

export class JLinkedList extends JArrayList {
  constructor(init?: unknown) {
    super(init);
    this.$cls = "LinkedList";
  }
  // Deque/Queue methods
  push(v: unknown) {
    this.addFirst(v);
  }
  pop() {
    return this.removeFirst();
  }
  peek() {
    return this.a.length ? this.a[0] : null;
  }
  element() {
    return this.getFirst();
  }
  offer(v: unknown) {
    return this.add(v);
  }
  poll() {
    return this.a.length ? this.removeFirst() : null;
  }
  offerFirst(v: unknown) {
    this.addFirst(v);
    return true;
  }
  offerLast(v: unknown) {
    this.addLast(v);
    return true;
  }
  peekFirst() {
    return this.peek();
  }
  peekLast() {
    return this.a.length ? this.a[this.a.length - 1] : null;
  }
  pollFirst() {
    return this.poll();
  }
  pollLast() {
    return this.a.length ? this.removeLast() : null;
  }
  override remove(o?: unknown) {
    if (arguments.length === 0) return this.removeFirst();
    return super.remove(o);
  }
  descendingIterator() {
    const l = new JArrayList();
    l.a = [...this.a].reverse();
    return l.iterator();
  }
}

export class JStack extends JArrayList {
  constructor() {
    super();
    this.$cls = "Stack";
    this.$kind = "list";
  }
  $stack = true;
  push(v: unknown) {
    this.modCount++;
    this.a.push(v);
    return v;
  }
  pop() {
    if (!this.a.length) thr("EmptyStackException");
    this.modCount++;
    return this.a.pop();
  }
  peek() {
    if (!this.a.length) thr("EmptyStackException");
    return this.a[this.a.length - 1];
  }
  empty() {
    return this.a.length === 0;
  }
  search(o: unknown) {
    for (let i = this.a.length - 1; i >= 0; i--) if (equals(this.a[i], o)) return this.a.length - i;
    return -1;
  }
  firstElement() {
    return this.getFirst();
  }
  lastElement() {
    return this.getLast();
  }
  elementAt(i: number) {
    return this.get(i);
  }
}

export class JArrayDeque extends JCollection {
  $kind = "deque" as const;
  $cls = "ArrayDeque";
  a: unknown[] = [];
  constructor(init?: unknown) {
    super();
    if (init !== undefined && typeof init !== "number" && init !== null) for (const x of iter(init)) this.addLast(x);
  }
  $items() {
    return this.a;
  }
  size() {
    return this.a.length;
  }
  private nn(v: unknown) {
    if (v === null || v === undefined) thr("NullPointerException", "ArrayDeque doesn't allow null elements");
  }
  addFirst(v: unknown) {
    this.nn(v);
    this.modCount++;
    this.a.unshift(v);
  }
  addLast(v: unknown) {
    this.nn(v);
    this.modCount++;
    this.a.push(v);
  }
  offerFirst(v: unknown) {
    this.addFirst(v);
    return true;
  }
  offerLast(v: unknown) {
    this.addLast(v);
    return true;
  }
  push(v: unknown) {
    this.addFirst(v);
  }
  add(v: unknown) {
    this.addLast(v);
    return true;
  }
  offer(v: unknown) {
    this.addLast(v);
    return true;
  }
  addAll(c: unknown) {
    for (const x of iter(c)) this.addLast(x);
    return true;
  }
  removeFirst() {
    if (!this.a.length) thr("NoSuchElementException");
    this.modCount++;
    return this.a.shift();
  }
  removeLast() {
    if (!this.a.length) thr("NoSuchElementException");
    this.modCount++;
    return this.a.pop();
  }
  pollFirst() {
    return this.a.length ? this.removeFirst() : null;
  }
  pollLast() {
    return this.a.length ? this.removeLast() : null;
  }
  pop() {
    return this.removeFirst();
  }
  poll() {
    return this.pollFirst();
  }
  remove(o?: unknown) {
    if (arguments.length === 0) return this.removeFirst();
    const k = this.a.findIndex((x) => equals(x, o));
    if (k < 0) return false;
    this.modCount++;
    this.a.splice(k, 1);
    return true;
  }
  element() {
    return this.getFirst();
  }
  getFirst() {
    if (!this.a.length) thr("NoSuchElementException");
    return this.a[0];
  }
  getLast() {
    if (!this.a.length) thr("NoSuchElementException");
    return this.a[this.a.length - 1];
  }
  peek() {
    return this.a.length ? this.a[0] : null;
  }
  peekFirst() {
    return this.peek();
  }
  peekLast() {
    return this.a.length ? this.a[this.a.length - 1] : null;
  }
  clear() {
    this.modCount++;
    this.a = [];
  }
  removeIf(f: (x: unknown) => boolean) {
    const before = this.a.length;
    this.a = this.a.filter((x) => !f(x));
    return before !== this.a.length;
  }
  descendingIterator() {
    const l = new JArrayList();
    l.a = [...this.a].reverse();
    return l.iterator();
  }
}

export class JPriorityQueue extends JCollection {
  $kind = "pq" as const;
  $cls = "PriorityQueue";
  q: unknown[] = [];
  private cmp: (a: unknown, b: unknown) => number;
  private comparatorFn: Cmp;
  constructor(a?: unknown, b?: unknown) {
    super();
    let comparator: Cmp = null;
    let init: unknown = null;
    if (typeof a === "function" || (a && typeof a === "object" && typeof (a as { compare?: unknown }).compare === "function" && !(a instanceof JCollection))) comparator = a as Cmp;
    else if (typeof b === "function") comparator = b as Cmp;
    else if (a && typeof a === "object") init = a;
    this.comparatorFn = comparator;
    this.cmp = cmpFn(comparator);
    if (init) for (const x of iter(init)) this.offer(x);
  }
  $items() {
    return this.q;
  }
  size() {
    return this.q.length;
  }
  comparator() {
    return this.comparatorFn;
  }
  add(v: unknown) {
    return this.offer(v);
  }
  offer(v: unknown) {
    if (v === null || v === undefined) thr("NullPointerException");
    this.modCount++;
    let k = this.q.length;
    this.q.push(v);
    if (k === 0) {
      // Java still compares the first element with itself to check it's Comparable.
      if (!this.comparatorFn) this.cmp(v, v);
      return true;
    }
    while (k > 0) {
      const parent = (k - 1) >>> 1;
      const e = this.q[parent];
      if (this.cmp(v, e) >= 0) break;
      this.q[k] = e;
      k = parent;
    }
    this.q[k] = v;
    return true;
  }
  peek() {
    return this.q.length ? this.q[0] : null;
  }
  element() {
    if (!this.q.length) thr("NoSuchElementException");
    return this.q[0];
  }
  poll() {
    if (!this.q.length) return null;
    this.modCount++;
    const result = this.q[0];
    const x = this.q.pop();
    if (this.q.length) this.siftDown(0, x);
    return result;
  }
  remove(o?: unknown) {
    if (arguments.length === 0) {
      if (!this.q.length) thr("NoSuchElementException");
      return this.poll();
    }
    const i = this.q.findIndex((x) => equals(x, o));
    if (i < 0) return false;
    this.removeAtIndex(i);
    return true;
  }
  private removeAtIndex(i: number) {
    this.modCount++;
    const s = this.q.length - 1;
    if (s === i) this.q.pop();
    else {
      const moved = this.q.pop();
      this.siftDown(i, moved);
      if (this.q[i] === moved) {
        // sift up
        let k = i;
        while (k > 0) {
          const parent = (k - 1) >>> 1;
          const e = this.q[parent];
          if (this.cmp(moved, e) >= 0) break;
          this.q[k] = e;
          k = parent;
        }
        this.q[k] = moved;
      }
    }
  }
  private siftDown(k0: number, x: unknown) {
    let k = k0;
    const n = this.q.length;
    const half = n >>> 1;
    while (k < half) {
      let child = 2 * k + 1;
      let c = this.q[child];
      const right = child + 1;
      if (right < n && this.cmp(c, this.q[right]) > 0) c = this.q[(child = right)];
      if (this.cmp(x, c) <= 0) break;
      this.q[k] = c;
      k = child;
    }
    this.q[k] = x;
  }
  clear() {
    this.modCount++;
    this.q = [];
  }
  addAll(c: unknown) {
    for (const x of iter(c)) this.offer(x);
    return true;
  }
}

// ---------------------------------------------------------------- maps and sets

interface MapEntry {
  key: unknown;
  value: unknown;
  hash: number;
  seq: number;
}

export class JEntry {
  constructor(private e: MapEntry) {}
  getKey() {
    return this.e.key;
  }
  getValue() {
    return this.e.value;
  }
  setValue(v: unknown) {
    const old = this.e.value;
    this.e.value = v;
    return old;
  }
  toString() {
    return `${str(this.e.key)}=${str(this.e.value)}`;
  }
  equals(o: unknown) {
    return o instanceof JEntry && equals(this.e.key, o.getKey()) && equals(this.e.value, o.getValue());
  }
  hashCode() {
    return hashCode(this.e.key) ^ hashCode(this.e.value);
  }
  get $entry() {
    return this.e;
  }
}

const spread = (h: number) => (h ^ (h >>> 16)) | 0;

export class JHashMap {
  $kind = "map" as const;
  $cls = "HashMap";
  protected buckets = new Map<number, MapEntry[]>();
  protected n = 0;
  protected cap = 16;
  protected seq = 0;
  modCount = 0;
  constructor(init?: unknown) {
    if (typeof init === "number") {
      if (init < 0) thr("IllegalArgumentException", `Illegal initial capacity: ${init}`);
      let c = 1;
      while (c < init) c *= 2;
      this.cap = Math.max(1, c);
    } else if (init instanceof JHashMap) for (const e of init.$ordered()) this.put(e.key, e.value);
  }
  protected find(key: unknown): MapEntry | undefined {
    const h = hashCode(key);
    return this.buckets.get(h)?.find((e) => equals(e.key, key));
  }
  /** Entries in the order Java iterates them. */
  $ordered(): MapEntry[] {
    const all: MapEntry[] = [];
    for (const list of this.buckets.values()) all.push(...list);
    const mask = this.cap - 1;
    return all.sort((a, b) => (spread(a.hash) & mask) - (spread(b.hash) & mask) || a.seq - b.seq);
  }
  $entries(): [unknown, unknown][] {
    return this.$ordered().map((e) => [e.key, e.value]);
  }
  size() {
    return this.n;
  }
  isEmpty() {
    return this.n === 0;
  }
  get(key: unknown) {
    const e = this.find(key);
    return e ? e.value : null;
  }
  getOrDefault(key: unknown, d: unknown) {
    const e = this.find(key);
    return e ? e.value : d;
  }
  containsKey(key: unknown) {
    return this.find(key) !== undefined;
  }
  containsValue(v: unknown) {
    return this.$ordered().some((e) => equals(e.value, v));
  }
  put(key: unknown, value: unknown) {
    const e = this.find(key);
    if (e) {
      const old = e.value;
      e.value = value;
      return old;
    }
    this.insert(key, value);
    return null;
  }
  protected insert(key: unknown, value: unknown) {
    const h = hashCode(key);
    let list = this.buckets.get(h);
    if (!list) this.buckets.set(h, (list = []));
    list.push({ key, value, hash: h, seq: this.seq++ });
    this.n++;
    this.modCount++;
    if (this.n > this.cap * 0.75) this.cap *= 2;
  }
  remove(key: unknown) {
    const h = hashCode(key);
    const list = this.buckets.get(h);
    const i = list?.findIndex((e) => equals(e.key, key)) ?? -1;
    if (!list || i < 0) return null;
    const [e] = list.splice(i, 1);
    if (!list.length) this.buckets.delete(h);
    this.n--;
    this.modCount++;
    return e!.value;
  }
  putIfAbsent(key: unknown, value: unknown) {
    const e = this.find(key);
    if (e && e.value !== null) return e.value;
    this.put(key, value);
    return null;
  }
  merge(key: unknown, value: unknown, f: (a: unknown, b: unknown) => unknown) {
    const e = this.find(key);
    if (!e || e.value === null) {
      this.put(key, value);
      return value;
    }
    const nv = f(e.value, value);
    if (nv === null) this.remove(key);
    else e.value = nv;
    return nv;
  }
  computeIfAbsent(key: unknown, f: (k: unknown) => unknown) {
    const e = this.find(key);
    if (e && e.value !== null) return e.value;
    const v = f(key);
    if (v !== null && v !== undefined) this.put(key, v);
    return v ?? null;
  }
  computeIfPresent(key: unknown, f: (k: unknown, v: unknown) => unknown) {
    const e = this.find(key);
    if (!e || e.value === null) return null;
    const v = f(key, e.value);
    if (v === null) this.remove(key);
    else e.value = v;
    return v;
  }
  compute(key: unknown, f: (k: unknown, v: unknown) => unknown) {
    const e = this.find(key);
    const v = f(key, e ? e.value : null);
    if (v === null || v === undefined) {
      if (e) this.remove(key);
      return null;
    }
    this.put(key, v);
    return v;
  }
  replace(key: unknown, value: unknown) {
    const e = this.find(key);
    if (!e) return null;
    const old = e.value;
    e.value = value;
    return old;
  }
  putAll(m: JHashMap) {
    for (const e of m.$ordered()) this.put(e.key, e.value);
  }
  clear() {
    this.buckets.clear();
    this.n = 0;
    this.modCount++;
  }
  keySet() {
    return new JKeyView(this, "keys");
  }
  values() {
    return new JKeyView(this, "values");
  }
  entrySet() {
    return new JKeyView(this, "entries");
  }
  forEach(f: (k: unknown, v: unknown) => void) {
    for (const e of this.$ordered()) f(e.key, e.value);
  }
  toString() {
    return `{${this.$ordered().map((e) => `${str(e.key)}=${str(e.value)}`).join(", ")}}`;
  }
  equals(o: unknown) {
    if (!(o instanceof JHashMap) || o.size() !== this.n) return false;
    return this.$ordered().every((e) => o.containsKey(e.key) && equals(e.value, o.get(e.key)));
  }
  hashCode() {
    let h = 0;
    for (const e of this.$ordered()) h = (h + (hashCode(e.key) ^ hashCode(e.value))) | 0;
    return h;
  }
}

export class JLinkedHashMap extends JHashMap {
  constructor(init?: unknown) {
    super(init);
    this.$cls = "LinkedHashMap";
  }
  override $ordered() {
    const all: MapEntry[] = [];
    for (const list of this.buckets.values()) all.push(...list);
    return all.sort((a, b) => a.seq - b.seq);
  }
}

export class JTreeMap extends JHashMap {
  private cmp: (a: unknown, b: unknown) => number;
  constructor(init?: unknown) {
    super(init instanceof JHashMap ? undefined : undefined);
    this.$cls = "TreeMap";
    this.cmp = cmpFn(typeof init === "function" || (init && typeof init === "object" && !(init instanceof JHashMap)) ? (init as Cmp) : null);
    if (init instanceof JHashMap) for (const e of init.$ordered()) this.put(e.key, e.value);
  }
  protected override find(key: unknown) {
    if (key === null || key === undefined) thr("NullPointerException");
    for (const list of this.buckets.values()) for (const e of list) if (this.cmp(e.key, key) === 0) return e;
    return undefined;
  }
  override put(key: unknown, value: unknown) {
    if (this.n === 0) this.cmp(key, key);
    return super.put(key, value);
  }
  override remove(key: unknown) {
    const e = this.find(key);
    if (!e) return null;
    return super.remove(e.key);
  }
  override $ordered() {
    const all: MapEntry[] = [];
    for (const list of this.buckets.values()) all.push(...list);
    return all.sort((a, b) => this.cmp(a.key, b.key));
  }
  private keysSorted() {
    return this.$ordered().map((e) => e.key);
  }
  firstKey() {
    const k = this.keysSorted();
    if (!k.length) thr("NoSuchElementException");
    return k[0];
  }
  lastKey() {
    const k = this.keysSorted();
    if (!k.length) thr("NoSuchElementException");
    return k[k.length - 1];
  }
  floorKey(x: unknown) {
    return [...this.keysSorted()].reverse().find((k) => this.cmp(k, x) <= 0) ?? null;
  }
  ceilingKey(x: unknown) {
    return this.keysSorted().find((k) => this.cmp(k, x) >= 0) ?? null;
  }
  lowerKey(x: unknown) {
    return [...this.keysSorted()].reverse().find((k) => this.cmp(k, x) < 0) ?? null;
  }
  higherKey(x: unknown) {
    return this.keysSorted().find((k) => this.cmp(k, x) > 0) ?? null;
  }
  private entryOf(k: unknown) {
    const e = k === null ? undefined : this.find(k);
    return e ? new JEntry(e) : null;
  }
  firstEntry() {
    return this.n ? this.entryOf(this.firstKey()) : null;
  }
  lastEntry() {
    return this.n ? this.entryOf(this.lastKey()) : null;
  }
  floorEntry(x: unknown) {
    return this.entryOf(this.floorKey(x));
  }
  ceilingEntry(x: unknown) {
    return this.entryOf(this.ceilingKey(x));
  }
  pollFirstEntry() {
    const e = this.firstEntry();
    if (e) this.remove(e.getKey());
    return e;
  }
  pollLastEntry() {
    const e = this.lastEntry();
    if (e) this.remove(e.getKey());
    return e;
  }
  headMap(to: unknown) {
    const m = new JTreeMap();
    for (const e of this.$ordered()) if (this.cmp(e.key, to) < 0) m.put(e.key, e.value);
    return m;
  }
  tailMap(from: unknown) {
    const m = new JTreeMap();
    for (const e of this.$ordered()) if (this.cmp(e.key, from) >= 0) m.put(e.key, e.value);
    return m;
  }
  descendingMap() {
    const m = new JLinkedHashMap();
    for (const e of [...this.$ordered()].reverse()) m.put(e.key, e.value);
    return m;
  }
}

/** keySet() / values() / entrySet() views (live, like Java's). */
class JKeyView extends JCollection {
  $kind = "set" as const;
  $cls: string;
  constructor(
    private m: JHashMap,
    private what: "keys" | "values" | "entries",
  ) {
    super();
    this.$cls = what === "keys" ? "KeySet" : what === "values" ? "Values" : "EntrySet";
    if (what === "values") (this as { $kind: string }).$kind = "list";
  }
  override $mod() {
    return this.m.modCount;
  }
  $items() {
    const es = this.m.$ordered();
    return this.what === "keys" ? es.map((e) => e.key) : this.what === "values" ? es.map((e) => e.value) : es.map((e) => new JEntry(e));
  }
  size() {
    return this.m.size();
  }
  remove(o: unknown) {
    if (this.what === "keys" && this.m.containsKey(o)) {
      this.m.remove(o);
      return true;
    }
    return false;
  }
  add() {
    return thr("UnsupportedOperationException");
  }
  override contains(o: unknown) {
    return this.what === "keys" ? this.m.containsKey(o) : super.contains(o);
  }
  removeIf(f: (x: unknown) => boolean) {
    let changed = false;
    for (const e of this.m.$ordered()) {
      const x = this.what === "keys" ? e.key : this.what === "values" ? e.value : new JEntry(e);
      if (f(x)) {
        this.m.remove(e.key);
        changed = true;
      }
    }
    return changed;
  }
}

export class JHashSet extends JCollection {
  $kind = "set" as const;
  $cls = "HashSet";
  protected m: JHashMap;
  constructor(init?: unknown, kind: "hash" | "linked" | "tree" = "hash") {
    super();
    const cmp = typeof init === "function" ? init : null;
    this.m = kind === "linked" ? new JLinkedHashMap() : kind === "tree" ? new JTreeMap(cmp ?? undefined) : new JHashMap(typeof init === "number" ? init : undefined);
    if (init !== undefined && init !== null && typeof init === "object") for (const x of iter(init)) this.add(x);
  }
  override $mod() {
    return this.m.modCount;
  }
  $items() {
    return this.m.$ordered().map((e) => e.key);
  }
  size() {
    return this.m.size();
  }
  add(v: unknown) {
    if (this.m.containsKey(v)) return false;
    this.m.put(v, true);
    return true;
  }
  addAll(c: unknown) {
    let changed = false;
    for (const x of iter(c)) changed = this.add(x) || changed;
    return changed;
  }
  remove(v: unknown) {
    if (!this.m.containsKey(v)) return false;
    this.m.remove(v);
    return true;
  }
  override contains(v: unknown) {
    return this.m.containsKey(v);
  }
  removeAll(c: unknown) {
    let changed = false;
    for (const x of iter(c)) changed = this.remove(x) || changed;
    return changed;
  }
  retainAll(c: unknown) {
    const keep = [...iter(c)];
    let changed = false;
    for (const x of this.$items()) if (!keep.some((y) => equals(x, y))) changed = this.remove(x) || changed;
    return changed;
  }
  removeIf(f: (x: unknown) => boolean) {
    let changed = false;
    for (const x of this.$items()) if (f(x)) changed = this.remove(x) || changed;
    return changed;
  }
  clear() {
    this.m.clear();
  }
  equals(o: unknown) {
    return o instanceof JHashSet && o.size() === this.size() && this.$items().every((x) => o.contains(x));
  }
  override hashCode() {
    let h = 0;
    for (const x of this.$items()) h = (h + hashCode(x)) | 0;
    return h;
  }
}

export class JLinkedHashSet extends JHashSet {
  constructor(init?: unknown) {
    super(init, "linked");
    this.$cls = "LinkedHashSet";
  }
}

export class JTreeSet extends JHashSet {
  constructor(init?: unknown) {
    super(init, "tree");
    this.$cls = "TreeSet";
  }
  private tm() {
    return this.m as JTreeMap;
  }
  first() {
    return this.tm().firstKey();
  }
  last() {
    return this.tm().lastKey();
  }
  floor(x: unknown) {
    return this.tm().floorKey(x);
  }
  ceiling(x: unknown) {
    return this.tm().ceilingKey(x);
  }
  lower(x: unknown) {
    return this.tm().lowerKey(x);
  }
  higher(x: unknown) {
    return this.tm().higherKey(x);
  }
  pollFirst() {
    if (!this.size()) return null;
    const k = this.first();
    this.remove(k);
    return k;
  }
  pollLast() {
    if (!this.size()) return null;
    const k = this.last();
    this.remove(k);
    return k;
  }
  headSet(to: unknown) {
    const s = new JTreeSet();
    for (const x of this.$items()) if (compare(x, to) < 0) s.add(x);
    return s;
  }
  tailSet(from: unknown) {
    const s = new JTreeSet();
    for (const x of this.$items()) if (compare(x, from) >= 0) s.add(x);
    return s;
  }
  descendingSet() {
    const s = new JLinkedHashSet();
    for (const x of [...this.$items()].reverse()) s.add(x);
    return s;
  }
}

// ---------------------------------------------------------------- StringBuilder, Random

export class JStringBuilder {
  s: string;
  $cls = "StringBuilder";
  constructor(init?: unknown) {
    this.s = typeof init === "string" ? init : init instanceof JStringBuilder ? init.s : "";
  }
  append(v: unknown, type = "") {
    this.s += Array.isArray(v) && (v as JArray).$jt === "char" ? v.join("") : str(v, type);
    return this;
  }
  toString() {
    return this.s;
  }
  length() {
    return this.s.length;
  }
  charAt(i: number) {
    if (i < 0 || i >= this.s.length) thr("StringIndexOutOfBoundsException", `index ${i},length ${this.s.length}`);
    return this.s[i]!;
  }
  reverse() {
    this.s = [...this.s].reverse().join("");
    return this;
  }
  insert(i: number, v: unknown) {
    if (i < 0 || i > this.s.length) thr("StringIndexOutOfBoundsException", `offset ${i}, length ${this.s.length}`);
    this.s = this.s.slice(0, i) + str(v) + this.s.slice(i);
    return this;
  }
  deleteCharAt(i: number) {
    if (i < 0 || i >= this.s.length) thr("StringIndexOutOfBoundsException", `index ${i},length ${this.s.length}`);
    this.s = this.s.slice(0, i) + this.s.slice(i + 1);
    return this;
  }
  delete(a: number, b: number) {
    this.s = this.s.slice(0, a) + this.s.slice(Math.min(b, this.s.length));
    return this;
  }
  replace(a: number, b: number, t: string) {
    this.s = this.s.slice(0, a) + t + this.s.slice(Math.min(b, this.s.length));
    return this;
  }
  setCharAt(i: number, c: string) {
    if (i < 0 || i >= this.s.length) thr("StringIndexOutOfBoundsException", `index ${i},length ${this.s.length}`);
    this.s = this.s.slice(0, i) + c + this.s.slice(i + 1);
  }
  setLength(n: number) {
    this.s = n <= this.s.length ? this.s.slice(0, n) : this.s + "\u0000".repeat(n - this.s.length);
  }
  indexOf(t: string) {
    return this.s.indexOf(t);
  }
  isEmpty() {
    return this.s.length === 0;
  }
  substring(a: number, b?: number) {
    return S.substring(this.s, a, b);
  }
  equals(o: unknown) {
    return this === o;
  }
}

/** java.util.Random with Java's exact LCG, seeded deterministically so runs are repeatable. */
export class JRandom {
  private seed: bigint;
  constructor(seed?: number) {
    this.seed = (BigInt(seed ?? 42) ^ 0x5deece66dn) & ((1n << 48n) - 1n);
  }
  private next(bits: number): number {
    this.seed = (this.seed * 0x5deece66dn + 0xbn) & ((1n << 48n) - 1n);
    return Number(BigInt.asIntN(32, this.seed >> BigInt(48 - bits)));
  }
  nextInt(a?: number, b?: number): number {
    if (a === undefined) return this.next(32);
    if (b !== undefined) return a + this.nextInt(b - a);
    if (a <= 0) thr("IllegalArgumentException", "bound must be positive");
    if ((a & -a) === a) return Number((BigInt(a) * BigInt(this.next(31))) >> 31n);
    let bits: number;
    let val: number;
    do {
      bits = this.next(31);
      val = bits % a;
    } while (bits - val + (a - 1) < 0 || bits - val + (a - 1) > 2147483647);
    return val;
  }
  nextDouble() {
    return (this.next(26) * 2 ** 27 + this.next(27)) * 2 ** -53;
  }
  nextBoolean() {
    return this.next(1) !== 0;
  }
  nextLong() {
    return this.next(32) * 2 ** 32 + this.next(32);
  }
}

// ---------------------------------------------------------------- iteration

export function iter(v: unknown): Iterable<unknown> {
  if (v === null || v === undefined) return thr("NullPointerException");
  if (Array.isArray(v)) return v;
  if (typeof v === "object" && Symbol.iterator in (v as object)) return v as Iterable<unknown>;
  return thr("ClassCastException", "not Iterable");
}

// ---------------------------------------------------------------- String methods

const sioobe = (msg: string): never => thr("StringIndexOutOfBoundsException", msg);

function javaRegex(re: string): RegExp {
  try {
    return new RegExp(re.replace(/\\p\{Alpha\}/g, "[A-Za-z]").replace(/\\p\{Punct\}/g, "[!-/:-@[-`{-~]"), "g");
  } catch {
    return thr("PatternSyntaxException", re);
  }
}

export const S = {
  length: (s: string) => s.length,
  charAt: (s: string, i: number) => (i < 0 || i >= s.length ? sioobe(`Index ${i} out of bounds for length ${s.length}`) : s[i]!),
  substring: (s: string, a: number, b?: number) => {
    const end = b ?? s.length;
    if (a < 0 || end > s.length || a > end) sioobe(`begin ${a}, end ${end}, length ${s.length}`);
    return s.slice(a, end);
  },
  equals: (s: string, o: unknown) => typeof o === "string" && s === o,
  equalsIgnoreCase: (s: string, o: unknown) => typeof o === "string" && s.toLowerCase() === o.toLowerCase(),
  compareTo: (s: string, o: string) => (o === null ? thr("NullPointerException") : compare(s, o)),
  compareToIgnoreCase: (s: string, o: string) => compare(s.toLowerCase(), o.toLowerCase()),
  indexOf: (s: string, t: string | number, from = 0) => s.indexOf(typeof t === "number" ? String.fromCharCode(t) : t, from),
  lastIndexOf: (s: string, t: string | number, from?: number) => s.lastIndexOf(typeof t === "number" ? String.fromCharCode(t) : t, from ?? Infinity),
  contains: (s: string, t: string) => (t === null ? thr("NullPointerException") : s.includes(String(t))),
  startsWith: (s: string, t: string) => s.startsWith(t),
  endsWith: (s: string, t: string) => s.endsWith(t),
  isEmpty: (s: string) => s.length === 0,
  isBlank: (s: string) => s.trim().length === 0,
  toCharArray: (s: string) => tag([...s], "char"),
  toUpperCase: (s: string) => s.toUpperCase(),
  toLowerCase: (s: string) => s.toLowerCase(),
  trim: (s: string) => s.replace(/^[\u0000-\u0020]+|[\u0000-\u0020]+$/g, ""),
  strip: (s: string) => s.trim(),
  split: (s: string, re: string, limit = 0) => {
    const parts = re.length === 1 && !/[.$|()[{^?*+\\]/.test(re) ? s.split(re) : s.split(javaRegex(re));
    if (limit > 0 && parts.length > limit) {
      const head = parts.slice(0, limit - 1);
      let rest = s;
      for (const h of head) rest = rest.slice(h.length + 1);
      parts.splice(0, parts.length, ...head, rest);
    }
    if (limit === 0) while (parts.length > 1 && parts[parts.length - 1] === "") parts.pop();
    return tag(s.length === 0 ? [""] : parts, "String");
  },
  replace: (s: string, a: string, b: string) => s.split(String(a)).join(String(b)),
  replaceAll: (s: string, re: string, rep: string) => s.replace(javaRegex(re), rep.replace(/\$(\d)/g, "$$$1")),
  repeat: (s: string, n: number) => (n < 0 ? thr("IllegalArgumentException", `count is negative: ${n}`) : s.repeat(n)),
  concat: (s: string, t: string) => s + t,
  hashCode: (s: string) => stringHash(s),
  toString: (s: string) => s,
  matches: (s: string, re: string) => new RegExp(`^(?:${re})$`).test(s),
  chars: () => thr("UnsupportedOperationException", "Streams aren't supported by VoidDSA's Java runner."),
  intern: (s: string) => s,
  formatted: (s: string, ...args: unknown[]) => format(s, args),
  stripLeading: (s: string) => s.trimStart(),
  stripTrailing: (s: string) => s.trimEnd(),
  getClass: () => ({ getSimpleName: () => "String", getName: () => "java.lang.String" }),
};

// ---------------------------------------------------------------- formatting

export function format(fmt: string, args: unknown[]): string {
  let k = 0;
  return fmt.replace(/%(-)?(0)?(\+)?(,)?(\d+)?(?:\.(\d+))?([dsfcbxXoeEn%])/g, (_m, left, zero, plus, comma, width, prec, conv: string) => {
    if (conv === "n") return "\n";
    if (conv === "%") return "%";
    if (k >= args.length) thr("MissingFormatArgumentException", `Format specifier '%${conv}'`);
    const v = args[k++];
    let s: string;
    switch (conv) {
      case "d":
        if (typeof v !== "number" || !Number.isInteger(v)) thr("IllegalFormatConversionException", `d != ${typeof v === "string" ? "java.lang.String" : "java.lang.Double"}`);
        s = comma ? (v as number).toLocaleString("en-US") : String(v);
        if (plus && (v as number) >= 0) s = "+" + s;
        break;
      case "f":
      case "e":
      case "E":
        if (typeof v !== "number") thr("IllegalFormatConversionException", `${conv} != java.lang.String`);
        s = conv === "f" ? (v as number).toFixed(prec === undefined ? 6 : Number(prec)) : (v as number).toExponential(prec === undefined ? 6 : Number(prec)).replace("e", conv === "E" ? "E" : "e");
        if (comma && conv === "f") {
          const [i, d] = s.split(".");
          s = Number(i).toLocaleString("en-US") + (d ? "." + d : "");
        }
        if (plus && (v as number) >= 0) s = "+" + s;
        break;
      case "x":
      case "X":
        s = ((v as number) >>> 0).toString(16);
        if (conv === "X") s = s.toUpperCase();
        break;
      case "o":
        s = ((v as number) >>> 0).toString(8);
        break;
      case "c":
        s = typeof v === "number" ? String.fromCharCode(v) : String(v);
        break;
      case "b":
        s = String(v !== null && v !== false && v !== undefined);
        break;
      default:
        s = str(v);
        if (prec !== undefined) s = s.slice(0, Number(prec));
    }
    if (width && s.length < Number(width)) s = left ? s.padEnd(Number(width)) : zero ? (s.startsWith("-") ? "-" + s.slice(1).padStart(Number(width) - 1, "0") : s.padStart(Number(width), "0")) : s.padStart(Number(width));
    return s;
  });
}
