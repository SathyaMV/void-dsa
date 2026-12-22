/** Static types for the Java compiler: just enough to give javac-like errors and pick Java semantics. */
import type { TypeNode } from "./ast";

export type Prim = "int" | "long" | "double" | "float" | "char" | "boolean" | "byte" | "short";

export type JType =
  | { readonly k: "prim"; readonly n: Prim }
  | { readonly k: "void" }
  | { readonly k: "null" }
  | { readonly k: "array"; readonly of: JType }
  | { readonly k: "class"; readonly n: string; readonly args: readonly JType[] }
  /** Unknown (generic type variable, raw type, unsupported expression): checks are skipped. */
  | { readonly k: "any"; readonly n?: string };

export const T = {
  int: { k: "prim", n: "int" } as JType,
  long: { k: "prim", n: "long" } as JType,
  double: { k: "prim", n: "double" } as JType,
  float: { k: "prim", n: "float" } as JType,
  char: { k: "prim", n: "char" } as JType,
  boolean: { k: "prim", n: "boolean" } as JType,
  void: { k: "void" } as JType,
  null: { k: "null" } as JType,
  any: { k: "any" } as JType,
  string: { k: "class", n: "String", args: [] } as JType,
  object: { k: "class", n: "Object", args: [] } as JType,
};

export const cls = (n: string, args: JType[] = []): JType => ({ k: "class", n, args });
export const arr = (of: JType, dims = 1): JType => (dims <= 0 ? of : arr({ k: "array", of }, dims - 1));

export const PRIMS = new Set<string>(["int", "long", "double", "float", "char", "boolean", "byte", "short"]);
const BOX: Record<Prim, string> = { int: "Integer", long: "Long", double: "Double", float: "Float", char: "Character", boolean: "Boolean", byte: "Byte", short: "Short" };
const UNBOX: Record<string, Prim> = Object.fromEntries(Object.entries(BOX).map(([p, b]) => [b, p as Prim]));

export const isPrim = (t: JType, n?: Prim): boolean => t.k === "prim" && (n === undefined || t.n === n);
export const isAny = (t: JType) => t.k === "any" || (t.k === "class" && t.n === "Object");
export const isString = (t: JType) => t.k === "class" && t.n === "String";
export const isBoxed = (t: JType) => t.k === "class" && t.n in UNBOX;
export const unboxed = (t: JType): JType => (t.k === "class" && t.n in UNBOX ? { k: "prim", n: UNBOX[t.n]! } : t);
export const boxed = (t: JType): JType => (t.k === "prim" ? cls(BOX[t.n]) : t);
export const isReference = (t: JType) => t.k === "class" || t.k === "array" || t.k === "null" || t.k === "any";

/** Numeric after unboxing (char counts: it's an integral type in Java). */
export const isNumeric = (t: JType) => {
  const u = unboxed(t);
  return u.k === "prim" && u.n !== "boolean";
};
export const isIntegral = (t: JType) => {
  const u = unboxed(t);
  return u.k === "prim" && (u.n === "int" || u.n === "long" || u.n === "char" || u.n === "short" || u.n === "byte");
};
export const isBool = (t: JType) => {
  const u = unboxed(t);
  return u.k === "prim" && u.n === "boolean";
};

const RANK: Record<string, number> = { byte: 1, short: 2, char: 2, int: 3, long: 4, float: 5, double: 6 };

/** Binary numeric promotion: int, long, float or double. */
export function promote(a: JType, b: JType): JType {
  const x = unboxed(a);
  const y = unboxed(b);
  if (x.k !== "prim" || y.k !== "prim") return T.any;
  if (x.n === "double" || y.n === "double") return T.double;
  if (x.n === "float" || y.n === "float") return T.float;
  if (x.n === "long" || y.n === "long") return T.long;
  return T.int;
}

/** Unary numeric promotion: byte, short and char become int. */
export function promoteUnary(a: JType): JType {
  const x = unboxed(a);
  if (x.k !== "prim") return T.any;
  return RANK[x.n]! <= 3 ? T.int : x;
}

export function typeStr(t: JType): string {
  switch (t.k) {
    case "prim":
      return t.n;
    case "void":
      return "void";
    case "null":
      return "<null>";
    case "any":
      return t.n ?? "Object";
    case "array":
      return `${typeStr(t.of)}[]`;
    case "class":
      return t.args.length ? `${t.n}<${t.args.map(typeStr).join(", ")}>` : t.n;
  }
}

export function fromNode(n: TypeNode, tvars: ReadonlySet<string> = new Set()): JType {
  let base: JType;
  if (PRIMS.has(n.name)) base = { k: "prim", n: n.name as Prim };
  else if (n.name === "void") base = T.void;
  else if (tvars.has(n.name)) base = { k: "any", n: n.name };
  else base = cls(n.name === "java.lang.String" ? "String" : n.name, n.args.map((a) => fromNode(a, tvars)));
  return arr(base, n.dims);
}

// ---------------------------------------------------------------- library

/** Library classes the runner implements, what they can be assigned to, and their type parameters. */
export const LIB_CLASSES: Record<string, { tparams: string[]; supers: string[] }> = {
  Object: { tparams: [], supers: [] },
  String: { tparams: [], supers: ["CharSequence", "Comparable"] },
  StringBuilder: { tparams: [], supers: ["CharSequence"] },
  Integer: { tparams: [], supers: ["Number", "Comparable"] },
  Long: { tparams: [], supers: ["Number", "Comparable"] },
  Double: { tparams: [], supers: ["Number", "Comparable"] },
  Float: { tparams: [], supers: ["Number", "Comparable"] },
  Short: { tparams: [], supers: ["Number", "Comparable"] },
  Byte: { tparams: [], supers: ["Number", "Comparable"] },
  Character: { tparams: [], supers: ["Comparable"] },
  Boolean: { tparams: [], supers: ["Comparable"] },
  Number: { tparams: [], supers: [] },
  CharSequence: { tparams: [], supers: [] },
  Comparable: { tparams: ["T"], supers: [] },
  Iterable: { tparams: ["E"], supers: [] },
  Collection: { tparams: ["E"], supers: ["Iterable"] },
  List: { tparams: ["E"], supers: ["Collection", "Iterable"] },
  ArrayList: { tparams: ["E"], supers: ["List", "Collection", "Iterable"] },
  LinkedList: { tparams: ["E"], supers: ["List", "Deque", "Queue", "Collection", "Iterable"] },
  Vector: { tparams: ["E"], supers: ["List", "Collection", "Iterable"] },
  Stack: { tparams: ["E"], supers: ["Vector", "List", "Collection", "Iterable"] },
  Queue: { tparams: ["E"], supers: ["Collection", "Iterable"] },
  Deque: { tparams: ["E"], supers: ["Queue", "Collection", "Iterable"] },
  ArrayDeque: { tparams: ["E"], supers: ["Deque", "Queue", "Collection", "Iterable"] },
  PriorityQueue: { tparams: ["E"], supers: ["Queue", "Collection", "Iterable"] },
  Set: { tparams: ["E"], supers: ["Collection", "Iterable"] },
  HashSet: { tparams: ["E"], supers: ["Set", "Collection", "Iterable"] },
  LinkedHashSet: { tparams: ["E"], supers: ["HashSet", "Set", "Collection", "Iterable"] },
  TreeSet: { tparams: ["E"], supers: ["Set", "SortedSet", "NavigableSet", "Collection", "Iterable"] },
  SortedSet: { tparams: ["E"], supers: ["Set", "Collection", "Iterable"] },
  NavigableSet: { tparams: ["E"], supers: ["SortedSet", "Set", "Collection", "Iterable"] },
  Map: { tparams: ["K", "V"], supers: [] },
  HashMap: { tparams: ["K", "V"], supers: ["Map"] },
  LinkedHashMap: { tparams: ["K", "V"], supers: ["HashMap", "Map"] },
  TreeMap: { tparams: ["K", "V"], supers: ["Map", "SortedMap", "NavigableMap"] },
  SortedMap: { tparams: ["K", "V"], supers: ["Map"] },
  NavigableMap: { tparams: ["K", "V"], supers: ["SortedMap", "Map"] },
  "Map.Entry": { tparams: ["K", "V"], supers: [] },
  Entry: { tparams: ["K", "V"], supers: [] },
  Iterator: { tparams: ["E"], supers: [] },
  Comparator: { tparams: ["T"], supers: [] },
  Random: { tparams: [], supers: [] },
  Scanner: { tparams: [], supers: [] },
  Math: { tparams: [], supers: [] },
  Arrays: { tparams: [], supers: [] },
  Collections: { tparams: [], supers: [] },
  System: { tparams: [], supers: [] },
  Objects: { tparams: [], supers: [] },
  Throwable: { tparams: [], supers: [] },
  Exception: { tparams: [], supers: ["Throwable"] },
  Error: { tparams: [], supers: ["Throwable"] },
  RuntimeException: { tparams: [], supers: ["Exception", "Throwable"] },
};

export const EXCEPTIONS: Record<string, string> = {
  Throwable: "",
  Exception: "Throwable",
  Error: "Throwable",
  RuntimeException: "Exception",
  ArithmeticException: "RuntimeException",
  ArrayIndexOutOfBoundsException: "IndexOutOfBoundsException",
  StringIndexOutOfBoundsException: "IndexOutOfBoundsException",
  IndexOutOfBoundsException: "RuntimeException",
  NullPointerException: "RuntimeException",
  IllegalArgumentException: "RuntimeException",
  IllegalStateException: "RuntimeException",
  NumberFormatException: "IllegalArgumentException",
  UnsupportedOperationException: "RuntimeException",
  ClassCastException: "RuntimeException",
  NegativeArraySizeException: "RuntimeException",
  ConcurrentModificationException: "RuntimeException",
  NoSuchElementException: "RuntimeException",
  EmptyStackException: "RuntimeException",
  InputMismatchException: "NoSuchElementException",
  StackOverflowError: "Error",
  OutOfMemoryError: "Error",
  AssertionError: "Error",
  InterruptedException: "Exception",
  CloneNotSupportedException: "Exception",
};
for (const name of Object.keys(EXCEPTIONS)) LIB_CLASSES[name] ??= { tparams: [], supers: ["Throwable"] };

export const isExceptionClass = (n: string) => n in EXCEPTIONS;
export function exceptionIsA(name: string, target: string): boolean {
  for (let n: string | undefined = name; n; n = EXCEPTIONS[n]) if (n === target) return true;
  return false;
}

/**
 * Instance methods: "name(params):ret" separated by spaces. Types use the class's
 * type parameters (E, K, V, T); "*" = any argument. Overloads with the same arity
 * are told apart by the first parameter (int vs anything else).
 */
const SIG: Record<string, string> = {
  Object: "equals(*):boolean hashCode():int toString():String getClass():*",
  String:
    "length():int charAt(int):char substring(int):String substring(int,int):String equals(*):boolean equalsIgnoreCase(String):boolean compareTo(String):int compareToIgnoreCase(String):int " +
    "indexOf(*):int indexOf(*,int):int lastIndexOf(*):int contains(*):boolean startsWith(String):boolean endsWith(String):boolean isEmpty():boolean isBlank():boolean toCharArray():char[] " +
    "toUpperCase():String toLowerCase():String trim():String strip():String split(String):String[] split(String,int):String[] replace(*,*):String replaceAll(String,String):String repeat(int):String " +
    "concat(String):String hashCode():int toString():String chars():* matches(String):boolean formatted(...):String strip():String stripLeading():String stripTrailing():String",
  StringBuilder:
    "append(*):StringBuilder toString():String length():int charAt(int):char reverse():StringBuilder insert(int,*):StringBuilder deleteCharAt(int):StringBuilder delete(int,int):StringBuilder " +
    "setCharAt(int,char):void setLength(int):void indexOf(String):int isEmpty():boolean substring(int):String substring(int,int):String replace(int,int,String):StringBuilder",
  Integer: "intValue():int longValue():long doubleValue():double equals(*):boolean compareTo(Integer):int hashCode():int toString():String",
  Long: "intValue():int longValue():long doubleValue():double equals(*):boolean compareTo(Long):int hashCode():int toString():String",
  Double: "intValue():int longValue():long doubleValue():double equals(*):boolean compareTo(Double):int hashCode():int toString():String isNaN():boolean",
  Character: "charValue():char equals(*):boolean compareTo(Character):int hashCode():int toString():String",
  Boolean: "booleanValue():boolean equals(*):boolean hashCode():int toString():String",
  Iterable: "iterator():Iterator<E> forEach(*):void",
  Collection:
    "size():int isEmpty():boolean contains(*):boolean add(E):boolean remove(*):boolean addAll(*):boolean removeAll(*):boolean retainAll(*):boolean containsAll(*):boolean clear():void " +
    "iterator():Iterator<E> forEach(*):void removeIf(*):boolean stream():* toArray():*",
  List: "get(int):E set(int,E):E add(int,E):void remove(int):E indexOf(*):int lastIndexOf(*):int sort(*):void subList(int,int):List<E> addAll(int,*):boolean getFirst():E getLast():E removeFirst():E removeLast():E addFirst(E):void addLast(E):void reversed():List<E>",
  Queue: "offer(E):boolean poll():E peek():E remove():E element():E",
  Deque:
    "push(E):void pop():E addFirst(E):void addLast(E):void offerFirst(E):boolean offerLast(E):boolean pollFirst():E pollLast():E peekFirst():E peekLast():E removeFirst():E removeLast():E " +
    "getFirst():E getLast():E descendingIterator():Iterator<E>",
  Vector: "get(int):E set(int,E):E add(int,E):void remove(int):E indexOf(*):int firstElement():E lastElement():E elementAt(int):E",
  Stack: "push(E):E pop():E peek():E empty():boolean search(*):int",
  PriorityQueue: "comparator():*",
  Set: "",
  SortedSet: "first():E last():E",
  NavigableSet: "floor(E):E ceiling(E):E lower(E):E higher(E):E pollFirst():E pollLast():E headSet(E):NavigableSet<E> tailSet(E):NavigableSet<E> descendingSet():NavigableSet<E>",
  Map:
    "put(K,V):V get(*):V getOrDefault(*,V):V containsKey(*):boolean containsValue(*):boolean remove(*):V size():int isEmpty():boolean clear():void putIfAbsent(K,V):V " +
    "keySet():Set<K> values():Collection<V> entrySet():Set<Map.Entry<K,V>> merge(K,V,*):V computeIfAbsent(K,*):V computeIfPresent(K,*):V compute(K,*):V forEach(*):void putAll(*):void replace(K,V):V",
  SortedMap: "firstKey():K lastKey():K",
  NavigableMap:
    "floorKey(K):K ceilingKey(K):K lowerKey(K):K higherKey(K):K firstEntry():Map.Entry<K,V> lastEntry():Map.Entry<K,V> pollFirstEntry():Map.Entry<K,V> pollLastEntry():Map.Entry<K,V> " +
    "floorEntry(K):Map.Entry<K,V> ceilingEntry(K):Map.Entry<K,V> headMap(K):NavigableMap<K,V> tailMap(K):NavigableMap<K,V> descendingMap():NavigableMap<K,V>",
  "Map.Entry": "getKey():K getValue():V setValue(V):V",
  Iterator: "hasNext():boolean next():E remove():void",
  Comparator: "compare(T,T):int reversed():Comparator<T> thenComparing(*):Comparator<T>",
  Comparable: "compareTo(T):int",
  Throwable: "getMessage():String toString():String printStackTrace():void",
  Random: "nextInt():int nextInt(int):int nextInt(int,int):int nextDouble():double nextBoolean():boolean nextLong():long",
};

export interface MethodSig {
  readonly name: string;
  readonly params: readonly string[];
  readonly ret: string;
  /** Class whose type parameters the signature uses. */
  readonly owner: string;
}

const parsed = new Map<string, MethodSig[]>();
function sigsOf(owner: string): MethodSig[] {
  let out = parsed.get(owner);
  if (out) return out;
  out = [];
  for (const part of (SIG[owner] ?? "").split(" ").filter(Boolean)) {
    const m = /^(\w+)\((.*)\):(.+)$/.exec(part);
    if (!m) continue;
    out.push({ name: m[1]!, params: m[2] ? m[2].split(",") : [], ret: m[3]!, owner });
  }
  parsed.set(owner, out);
  return out;
}

/** All classes whose methods apply to `name` (itself, its supertypes, Object). */
export function lineage(name: string): string[] {
  const out = [name];
  const info = LIB_CLASSES[name === "Entry" ? "Map.Entry" : name];
  if (info) for (const s of info.supers) out.push(s);
  if (isExceptionClass(name)) out.push("Throwable");
  out.push("Object");
  return [...new Set(out)];
}

export function libMethods(className: string, name: string): MethodSig[] {
  const cn = className === "Entry" ? "Map.Entry" : className;
  return lineage(cn).flatMap((c) => sigsOf(c).filter((s) => s.name === name));
}

/** Parses a signature type like "List<E>" or "Map.Entry<K,V>" with type parameters bound. */
export function sigType(s: string, bind: (tv: string) => JType): JType {
  if (s === "*") return T.any;
  if (s.endsWith("[]")) return arr(sigType(s.slice(0, -2), bind));
  if (PRIMS.has(s)) return { k: "prim", n: s as Prim };
  if (s === "void") return T.void;
  if (/^[A-Z]$/.test(s)) return bind(s);
  const m = /^([\w.]+)<(.+)>$/.exec(s);
  if (!m) return cls(s);
  const args: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of m[2]!) {
    if (ch === "<") depth++;
    if (ch === ">") depth--;
    if (ch === "," && depth === 0) {
      args.push(cur);
      cur = "";
    } else cur += ch;
  }
  args.push(cur);
  return cls(m[1]!, args.map((a) => sigType(a.trim(), bind)));
}

/** Binds a library class's type parameters from a concrete type (List<Integer> → E = Integer). */
export function binder(t: JType, owner: string): (tv: string) => JType {
  const info = LIB_CLASSES[owner];
  return (tv) => {
    if (t.k !== "class") return T.any;
    const own = LIB_CLASSES[t.n === "Entry" ? "Map.Entry" : t.n];
    // Map's K,V line up with HashMap's K,V; E with E; Comparator T with T.
    const idx = (own?.tparams ?? info?.tparams ?? []).indexOf(tv);
    const v = idx >= 0 ? t.args[idx] : undefined;
    return v ?? T.any;
  };
}

/** Element type when iterating with for-each. */
export function iterElem(t: JType): JType | null {
  if (t.k === "array") return t.of;
  if (t.k === "any") return T.any;
  if (t.k !== "class") return null;
  if (t.n === "String") return null;
  const lin = lineage(t.n);
  if (lin.includes("Iterable") || lin.includes("Collection") || ["List", "Set", "Queue", "Deque", "Collection", "Iterable"].includes(t.n)) return t.args[0] ?? T.any;
  if (LIB_CLASSES[t.n]) return null;
  return T.any;
}

/** Can a value of type `from` be assigned to `to`? Lenient whenever something is unknown. */
export function assignable(from: JType, to: JType, userClasses: ReadonlySet<string>, constant?: number): boolean {
  if (to.k === "any" || from.k === "any") return true;
  if (to.k === "void" || from.k === "void") return false;
  if (to.k === "prim") {
    const f = unboxed(from);
    if (f.k !== "prim") return false;
    if (f.n === to.n) return true;
    if (to.n === "boolean" || f.n === "boolean") return false;
    // int constants fit into char/byte/short when in range
    if (constant !== undefined && f.n === "int" && (to.n === "char" || to.n === "byte" || to.n === "short")) {
      const [lo, hi] = to.n === "char" ? [0, 65535] : to.n === "byte" ? [-128, 127] : [-32768, 32767];
      return constant >= lo && constant <= hi;
    }
    if (f.n === "char") return RANK[to.n]! >= 3;
    if (to.n === "char") return false;
    return RANK[f.n]! <= RANK[to.n]!;
  }
  if (from.k === "null") return true;
  if (to.k === "array") {
    if (from.k !== "array") return false;
    if (from.of.k === "prim" || to.of.k === "prim") return from.of.k === to.of.k && (from.of as { n: string }).n === (to.of as { n: string }).n;
    return assignable(from.of, to.of, userClasses);
  }
  if (to.k !== "class") return false;
  if (to.n === "Object") return true;
  if (from.k === "prim") {
    if (isBoxed(to)) {
      const u = unboxed(to) as { n: string };
      return u.n === from.n || (constant !== undefined && from.n === "int" && ["Character", "Short", "Byte"].includes(to.n));
    }
    if (to.n === "Number") return from.n !== "boolean" && from.n !== "char";
    return to.n === "Comparable" || to.n === "Serializable";
  }
  if (from.k === "array") return to.n === "Object" || to.n === "Cloneable";
  if (from.k !== "class") return true;
  if (from.n === to.n) return true;
  if (userClasses.has(from.n) || userClasses.has(to.n)) return false;
  const lin = lineage(from.n);
  if (lin.includes(to.n)) return true;
  if (isExceptionClass(from.n) && isExceptionClass(to.n)) return exceptionIsA(from.n, to.n);
  // Unknown library pairs: don't block the learner on our incomplete model.
  return !(LIB_CLASSES[from.n] && LIB_CLASSES[to.n]);
}

/** Default value for fields and array slots. */
export function defaultValueCode(t: JType): string {
  if (t.k === "prim") return t.n === "boolean" ? "false" : t.n === "char" ? `"\\u0000"` : "0";
  return "null";
}
