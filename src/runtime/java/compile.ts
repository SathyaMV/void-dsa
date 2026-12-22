/**
 * Compiles the Java subset to traced JavaScript.
 *
 * One pass does both jobs a learner cares about:
 *  - javac-style compile errors ("cannot find symbol", "incompatible types:
 *    possible lossy conversion from double to int", "missing return statement",
 *    "non-static method … cannot be referenced from a static context"...);
 *  - code generation with Java semantics: int overflow wraps, integer division
 *    truncates, char is a 16-bit number in arithmetic, unboxing null throws, and
 *    array/field access throws Java's exceptions with Java's messages.
 *
 * Every statement records a step ($$s) with the frame's variables and their
 * declared Java types, like the JavaScript instrumenter does.
 */
import type * as A from "./ast";
import { JavaCompileError } from "./lexer";
import { parseJava } from "./parser";
import * as Ty from "./types";
import { type JType, T } from "./types";

export interface CompiledJava {
  /** Body of a function taking ($$rt, $$s, $$c, $$enter, $$leave, $$r, $$x) and returning the classes. */
  readonly code: string;
  readonly classes: readonly string[];
  readonly warnings: readonly { line: number; message: string }[];
}

interface FieldInfo {
  readonly name: string;
  readonly type: JType;
  readonly isStatic: boolean;
  readonly decl: A.FieldDecl;
}
interface MethodInfo {
  readonly name: string;
  readonly js: string;
  readonly params: readonly { name: string; type: JType }[];
  readonly ret: JType;
  readonly isStatic: boolean;
  readonly decl: A.MethodDecl;
  readonly tvars: ReadonlySet<string>;
}
interface ClassInfo {
  readonly name: string;
  readonly js: string;
  readonly decl: A.ClassDecl;
  readonly fields: Map<string, FieldInfo>;
  readonly methods: Map<string, MethodInfo[]>;
  readonly ctors: { arity: number; decl: A.CtorDecl; params: { name: string; type: JType }[] }[];
  readonly tvars: ReadonlySet<string>;
  readonly outer: ClassInfo | null;
  readonly isStatic: boolean;
}
interface Local {
  readonly name: string;
  readonly js: string;
  readonly type: JType;
  readonly isFinal: boolean;
}
interface Ctx {
  readonly cls: ClassInfo;
  readonly isStatic: boolean;
  /** null inside lambdas (any return allowed). */
  readonly ret: JType | null;
  readonly where: string;
  readonly scopes: Map<string, Local>[];
  readonly traced: boolean;
  readonly tvars: ReadonlySet<string>;
  readonly isCtor: boolean;
}
interface TypeRef {
  readonly kind: "user" | "lib" | "pkg";
  readonly name: string;
  readonly info?: ClassInfo;
}
interface R {
  readonly code: string;
  readonly type: JType;
  readonly text: string;
  readonly constVal?: number | string | boolean;
  readonly ref?: TypeRef;
}

const JS_RESERVED = new Set(["arguments", "await", "delete", "eval", "export", "function", "in", "let", "typeof", "var", "with", "yield", "debugger", "undefined", "NaN", "Infinity", "Math", "Object", "Array", "String", "Number", "Boolean", "Symbol", "BigInt", "JSON", "Error", "Map", "Set"]);
const jsName = (n: string) => (JS_RESERVED.has(n) || n.startsWith("$$") || n.startsWith("J$") ? `${n}$` : n);

const UTIL = new Set([
  "List", "ArrayList", "LinkedList", "Map", "HashMap", "LinkedHashMap", "TreeMap", "Set", "HashSet", "LinkedHashSet", "TreeSet", "Queue", "Deque", "ArrayDeque", "Stack", "Vector",
  "PriorityQueue", "Arrays", "Collections", "Iterator", "Comparator", "Random", "Scanner", "Objects", "Collection", "SortedMap", "NavigableMap", "SortedSet", "NavigableSet",
  "NoSuchElementException", "ConcurrentModificationException", "EmptyStackException", "InputMismatchException",
]);
const ABSTRACT = new Set(["List", "Map", "Set", "Queue", "Deque", "Collection", "Iterable", "SortedMap", "NavigableMap", "SortedSet", "NavigableSet", "Comparator", "Comparable", "Number", "CharSequence", "Iterator"]);
const LANG_STATIC = new Set(["Math", "Integer", "Long", "Double", "Float", "Short", "Byte", "Character", "Boolean", "String", "System", "Objects", "Arrays", "Collections", "List", "Set", "Map", "Comparator"]);

/** Static library methods: "params:ret". Params: n numeric, c char, s String, * anything. Ret tokens: N promoted numeric, A1 first arg's type, E1 element of first arg. */
const STATIC: Record<string, Record<string, string>> = {
  Math: {
    max: "n,n:N", min: "n,n:N", abs: "n:N", pow: "n,n:double", sqrt: "n:double", cbrt: "n:double", floor: "n:double", ceil: "n:double", round: "n:long", rint: "n:double",
    random: ":double", floorDiv: "n,n:N", floorMod: "n,n:N", log: "n:double", log10: "n:double", exp: "n:double", hypot: "n,n:double", signum: "n:double",
    sin: "n:double", cos: "n:double", tan: "n:double", atan: "n:double", atan2: "n,n:double", toRadians: "n:double", toDegrees: "n:double",
    addExact: "n,n:N", subtractExact: "n,n:N", multiplyExact: "n,n:N", negateExact: "n:N", toIntExact: "n:int",
  },
  Integer: {
    parseInt: "s,*:int", valueOf: "*,*:Integer", toString: "n,*:String", toBinaryString: "n:String", toHexString: "n:String", toOctalString: "n:String", compare: "n,n:int",
    max: "n,n:int", min: "n,n:int", sum: "n,n:int", bitCount: "n:int", signum: "n:int", reverse: "n:int", highestOneBit: "n:int", lowestOneBit: "n:int",
    numberOfTrailingZeros: "n:int", numberOfLeadingZeros: "n:int", hashCode: "n:int",
  },
  Long: { parseLong: "s:long", valueOf: "*:Long", toString: "n:String", compare: "n,n:int", max: "n,n:long", min: "n,n:long", sum: "n,n:long", hashCode: "n:int" },
  Double: { parseDouble: "s:double", valueOf: "*:Double", toString: "n:String", compare: "n,n:int", isNaN: "n:boolean", isInfinite: "n:boolean", max: "n,n:double", min: "n,n:double", sum: "n,n:double" },
  Character: {
    isDigit: "c:boolean", isLetter: "c:boolean", isLetterOrDigit: "c:boolean", isAlphabetic: "*:boolean", isUpperCase: "c:boolean", isLowerCase: "c:boolean", isWhitespace: "c:boolean",
    isSpaceChar: "c:boolean", toUpperCase: "c:char", toLowerCase: "c:char", getNumericValue: "c:int", digit: "c,n:int", forDigit: "n,n:char", valueOf: "c:Character", toString: "c:String",
    compare: "c,c:int", isDefined: "c:boolean", hashCode: "c:int",
  },
  Boolean: { parseBoolean: "s:boolean", valueOf: "*:Boolean", toString: "*:String", compare: "*,*:int", logicalAnd: "*,*:boolean", logicalOr: "*,*:boolean", logicalXor: "*,*:boolean" },
  String: { valueOf: "*,*,*:String", copyValueOf: "*:String", join: "...:String", format: "...:String" },
  Arrays: { sort: "...:void", fill: "...:void", toString: "*:String", deepToString: "*:String", asList: "...:L", copyOf: "*,n:A1", copyOfRange: "*,n,n:A1", equals: "*,*:boolean", deepEquals: "*,*:boolean", hashCode: "*:int", binarySearch: "*,*:int", stream: "*:*" },
  Collections: {
    sort: "...:void", reverse: "*:void", swap: "*,n,n:void", max: "...:E1", min: "...:E1", frequency: "*,*:int", shuffle: "...:void", unmodifiableList: "*:A1", unmodifiableSet: "*:A1",
    unmodifiableMap: "*:A1", emptyList: ":List", emptyMap: ":Map", emptySet: ":Set", singletonList: "*:L", reverseOrder: "...:Comparator", nCopies: "n,*:List", addAll: "...:boolean", fill: "*,*:void",
  },
  System: { currentTimeMillis: ":long", nanoTime: ":long", arraycopy: "*,n,*,n,n:void", exit: "n:void", identityHashCode: "*:int", lineSeparator: ":String" },
  Objects: { equals: "*,*:boolean", hash: "...:int", hashCode: "*:int", isNull: "*:boolean", nonNull: "*:boolean", requireNonNull: "*,*:A1", toString: "*,*:String" },
  List: { of: "...:L", copyOf: "*:List" },
  Set: { of: "...:S", copyOf: "*:Set" },
  Map: { of: "...:Map", entry: "*,*:Map.Entry" },
  Comparator: { naturalOrder: ":Comparator", reverseOrder: ":Comparator", comparingInt: "*:Comparator", comparingLong: "*:Comparator", comparingDouble: "*:Comparator", comparing: "*,*:Comparator" },
};

const STATIC_FIELDS: Record<string, Record<string, JType>> = {
  Integer: { MAX_VALUE: T.int, MIN_VALUE: T.int },
  Long: { MAX_VALUE: T.long, MIN_VALUE: T.long },
  Double: { MAX_VALUE: T.double, MIN_VALUE: T.double, POSITIVE_INFINITY: T.double, NEGATIVE_INFINITY: T.double, NaN: T.double },
  Float: { MAX_VALUE: T.float, MIN_VALUE: T.float },
  Short: { MAX_VALUE: { k: "prim", n: "short" }, MIN_VALUE: { k: "prim", n: "short" } },
  Byte: { MAX_VALUE: { k: "prim", n: "byte" }, MIN_VALUE: { k: "prim", n: "byte" } },
  Character: { MAX_VALUE: T.char, MIN_VALUE: T.char },
  Boolean: { TRUE: Ty.cls("Boolean"), FALSE: Ty.cls("Boolean") },
  Math: { PI: T.double, E: T.double },
  System: { out: Ty.cls("PrintStream"), err: Ty.cls("PrintStream") },
  String: { CASE_INSENSITIVE_ORDER: Ty.cls("Comparator", [T.string]) },
};

const fail = (msg: string, node: { line: number; col?: number }, hint?: string, kind: "compile" | "unsupported" = "compile"): never => {
  throw new JavaCompileError(msg, node.line, node.col ?? 1, hint, kind);
};

/** Short source text of an expression, for error messages ("node.next", "arr[i]"). */
function text(e: A.Expr | A.ArrayInit): string {
  switch (e.kind) {
    case "lit":
      return e.text;
    case "name":
      return e.name;
    case "this":
      return "this";
    case "field":
      return `${text(e.target)}.${e.name}`;
    case "index":
      return `${text(e.target)}[${text(e.index)}]`;
    case "call":
      return `${e.target ? text(e.target) + "." : ""}${e.name}(${e.args.map(text).join(", ")})`;
    case "new":
      return `new ${e.type.name}(...)`;
    case "binary":
      return `${text(e.left)} ${e.op} ${text(e.right)}`;
    case "unary":
      return `${e.op}${text(e.expr)}`;
    case "cast":
      return `(${e.type.name}) ${text(e.expr)}`;
    case "cond":
      return `${text(e.test)} ? ${text(e.then)} : ${text(e.else)}`;
    case "assign":
      return `${text(e.target)} ${e.op} ${text(e.value)}`;
    case "incdec":
      return e.prefix ? `${e.op}${text(e.target)}` : `${text(e.target)}${e.op}`;
    default:
      return "…";
  }
}

const q = JSON.stringify;
const article = (t: string) => `${/^[aeiou]/i.test(t) ? "an" : "a"} ${t}`;

export function compileJava(src: string): CompiledJava {
  const unit = parseJava(src);
  return new Compiler(unit).run();
}

class Compiler {
  private classes = new Map<string, ClassInfo>();
  private warnings: { line: number; message: string }[] = [];
  private tmp = 0;

  constructor(private unit: A.CompilationUnit) {}

  // ------------------------------------------------------------ declarations
  run(): CompiledJava {
    if (!this.unit.classes.length) fail("no class found", { line: 1 }, "Java code lives inside a class, e.g. public class Solution { ... }");
    const collect = (decl: A.ClassDecl, outer: ClassInfo | null) => {
      if (this.classes.has(decl.name)) fail(`duplicate class: ${decl.name}`, decl);
      if (Ty.LIB_CLASSES[decl.name] && ["String", "Object", "Integer", "Math", "System"].includes(decl.name)) fail(`class ${decl.name} would hide java.lang.${decl.name}`, decl, "Pick a different class name.");
      const tvars = new Set([...(outer?.tvars ?? []), ...decl.typeParams]);
      const info: ClassInfo = { name: decl.name, js: `J$${decl.name}`, decl, fields: new Map(), methods: new Map(), ctors: [], tvars, outer, isStatic: !outer || decl.isStatic };
      this.classes.set(decl.name, info);
      for (const n of decl.nested) collect(n, info);
    };
    for (const c of this.unit.classes) collect(c, null);
    for (const info of this.classes.values()) this.declare(info);

    let code = `"use strict";\nlet $$t;\n`;
    for (const info of this.classes.values()) code += this.emitClass(info);
    // Static field initialisers, in declaration order.
    for (const info of this.classes.values()) {
      for (const f of info.fields.values()) {
        if (!f.isStatic) continue;
        const ctx = this.ctxFor(info, true, null, `class ${info.name}`, false);
        const init = f.decl.init ? this.initializer(f.decl.init, f.type, ctx, f.decl) : Ty.defaultValueCode(f.type);
        code += `${info.js}.${jsName(f.name)} = ${init};\n`;
      }
    }
    code += `return { ${[...this.classes.values()].map((c) => `${q(c.name)}: ${c.js}`).join(", ")} };\n`;
    return { code, classes: [...this.classes.keys()], warnings: this.warnings };
  }

  private declare(info: ClassInfo) {
    const d = info.decl;
    for (const f of d.fields) {
      if (info.fields.has(f.name)) fail(`variable ${f.name} is already defined in class ${info.name}`, f);
      info.fields.set(f.name, { name: f.name, type: this.resolveType(f.type, info.tvars), isStatic: f.isStatic, decl: f });
    }
    for (const m of d.methods) {
      const tvars = new Set([...info.tvars, ...m.typeParams]);
      const list = info.methods.get(m.name) ?? [];
      if (list.some((x) => x.params.length === m.params.length))
        fail(`method ${m.name} with ${m.params.length} parameter${m.params.length === 1 ? "" : "s"} is already defined in class ${info.name}`, m, "VoidDSA's Java runner tells overloaded methods apart by their number of parameters only.", "unsupported");
      const params = m.params.map((p) => ({ name: p.name, type: this.resolveType(p.type, tvars) }));
      this.checkDuplicateParams(m.params, `method ${m.name}`);
      list.push({ name: m.name, js: m.name, params, ret: this.resolveType(m.ret, tvars), isStatic: m.isStatic, decl: m, tvars });
      info.methods.set(m.name, list);
    }
    for (const [name, list] of info.methods) if (list.length > 1) for (const m of list) (m as { js: string }).js = `${name}$${m.params.length}`;
    for (const c of d.ctors) {
      if (info.ctors.some((x) => x.arity === c.params.length)) fail(`constructor ${info.name} with ${c.params.length} parameters is already defined`, c, undefined, "unsupported");
      this.checkDuplicateParams(c.params, `constructor ${info.name}`);
      info.ctors.push({ arity: c.params.length, decl: c, params: c.params.map((p) => ({ name: p.name, type: this.resolveType(p.type, info.tvars) })) });
    }
  }

  private checkDuplicateParams(params: readonly A.Param[], where: string) {
    const seen = new Set<string>();
    for (const p of params) {
      if (seen.has(p.name)) fail(`variable ${p.name} is already defined in ${where}`, p);
      seen.add(p.name);
    }
  }

  private imported(name: string): boolean {
    if (!UTIL.has(name) && name !== "Entry" && name !== "Map.Entry") return true;
    const imps = this.unit.imports;
    if (imps.includes("java.util.*")) return true;
    if (name === "Entry") return imps.includes("java.util.Map.Entry") || imps.includes("java.util.Map.*");
    if (name === "Map.Entry") return imps.includes("java.util.Map");
    return imps.includes(`java.util.${name}`);
  }

  /** Checks a written type exists and is imported; converts it. */
  private resolveType(n: A.TypeNode, tvars: ReadonlySet<string>): JType {
    const check = (t: A.TypeNode, asArg: boolean) => {
      if (Ty.PRIMS.has(t.name) || t.name === "void") {
        if (asArg && t.dims === 0) fail(`unexpected type\n  required: reference\n  found:    ${t.name}`, t, `Generic types need a class: use ${Ty.typeStr(Ty.boxed({ k: "prim", n: t.name as Ty.Prim }))} instead of ${t.name}, e.g. List<${Ty.typeStr(Ty.boxed({ k: "prim", n: t.name as Ty.Prim }))}>.`);
        return;
      }
      if (tvars.has(t.name) || this.classes.has(t.name) || t.name === "Object") {
        /* ok */
      } else if (Ty.LIB_CLASSES[t.name] || t.name === "Map.Entry" || t.name === "PrintStream" || Ty.isExceptionClass(t.name)) {
        if (!this.imported(t.name)) this.missingImport(t.name, t);
      } else if (t.name !== "?") fail(`cannot find symbol\n  symbol:   class ${t.name}`, t, this.classHint(t.name));
      for (const a of t.args) check(a, true);
    };
    check(n, false);
    return Ty.fromNode(n, tvars);
  }

  private classHint(name: string): string | undefined {
    const lower = name.toLowerCase();
    const known = [...Object.keys(Ty.LIB_CLASSES), ...this.classes.keys()].find((k) => k.toLowerCase() === lower);
    if (known) return `Did you mean ${known}? Java is case-sensitive.`;
    if (name === "string") return "Did you mean String? Java is case-sensitive.";
    return undefined;
  }

  private missingImport(name: string, at: { line: number; col?: number }): never {
    return fail(`cannot find symbol\n  symbol:   class ${name}`, at, `Add "import java.util.${name === "Entry" ? "Map.Entry" : name.replace("Map.Entry", "Map")};" (or "import java.util.*;") at the top of the file.`);
  }

  private ctxFor(cls: ClassInfo, isStatic: boolean, ret: JType | null, where: string, traced: boolean, tvars: ReadonlySet<string> = cls.tvars, isCtor = false): Ctx {
    return { cls, isStatic, ret, where, scopes: [new Map()], traced, tvars, isCtor };
  }

  // ------------------------------------------------------------ classes
  private emitClass(info: ClassInfo): string {
    const d = info.decl;
    let out = `class ${info.js} {\n`;
    // Constructor: initialise fields, then dispatch on argument count.
    const ctors = info.ctors.length ? info.ctors : [{ arity: 0, decl: null, params: [] }];
    out += `  constructor(...a) { this.$$fi(); switch (a.length) { ${ctors.map((c) => `case ${c.arity}: this.$$c${c.arity}(...a); break;`).join(" ")} default: throw new Error("no constructor"); } }\n`;
    const fctx = this.ctxFor(info, false, null, `class ${info.name}`, false);
    out += `  $$fi() { ${[...info.fields.values()].filter((f) => !f.isStatic).map((f) => `this.${jsName(f.name)} = ${f.decl.init ? this.initializer(f.decl.init, f.type, fctx, f.decl) : Ty.defaultValueCode(f.type)};`).join(" ")} }\n`;
    for (const c of ctors) {
      if (!c.decl) {
        out += `  $$c0() {}\n`;
        continue;
      }
      const ctx = this.ctxFor(info, false, T.void, `constructor ${info.name}`, true, info.tvars, true);
      const params = c.params.map((p) => this.declareLocal(ctx, p.name, p.type, false, c.decl));
      const body = c.decl.body.body.map((s, i) => {
        if (s.kind === "ctorcall") {
          if (i !== 0) fail(`call to ${s.target} must be first statement in constructor`, s);
          if (s.target === "super") return "";
          const target = info.ctors.find((x) => x.arity === s.args.length);
          if (!target) fail(`constructor ${info.name} in class ${info.name} cannot be applied to given types`, s);
          const args = s.args.map((a, k) => this.conv(this.expr(a, ctx, target!.params[k]!.type), target!.params[k]!.type, a, "argument"));
          return `${this.step(s, ctx)} this.$$c${s.args.length}(${args.join(", ")});`;
        }
        return this.stmt(s, ctx);
      });
      out += `  $$c${c.arity}(${params.join(", ")}) { $$enter(${q(`new ${info.name}`)}, ${c.decl.line}); try { ${this.unreachableCheck(c.decl.body.body)}${body.join("\n")} } catch ($$e) { $$x(); throw $$e; } finally { $$leave(); } }\n`;
    }
    for (const list of info.methods.values()) for (const m of list) out += this.emitMethod(info, m);
    out += `}\n${info.js}.$$name = ${q(info.name)};\n${info.js}.$$fields = ${q([...info.fields.values()].filter((f) => !f.isStatic).map((f) => [f.name, Ty.typeStr(f.type)]))};\n`;
    void d;
    return out;
  }

  private emitMethod(info: ClassInfo, m: MethodInfo): string {
    const d = m.decl;
    if (!d.body) return "";
    const ctx = this.ctxFor(info, m.isStatic, m.ret, `method ${m.name}`, true, m.tvars);
    const params = m.params.map((p) => this.declareLocal(ctx, p.name, p.type, false, d));
    this.unreachableCheck(d.body.body);
    const body = d.body.body.map((s) => this.stmt(s, ctx)).join("\n");
    if (m.ret.k !== "void" && this.canComplete(d.body)) fail("missing return statement", { line: d.body.endLine, col: 1 }, `Every path through ${m.name} must end with a return statement that gives ${article(Ty.typeStr(m.ret))}.`);
    return `  ${m.isStatic ? "static " : ""}${m.js}(${params.join(", ")}) { $$enter(${q(m.name)}, ${d.line}); try {\n${body}\n} catch ($$e) { $$x(); throw $$e; } finally { $$leave(); } }\n`;
  }

  private initializer(init: A.Expr | A.ArrayInit, type: JType, ctx: Ctx, at: { line: number; col: number }): string {
    if (init.kind === "arrayinit") return this.arrayInit(init, type, ctx);
    return this.conv(this.expr(init, ctx, type), type, at, "assignment");
  }

  // ------------------------------------------------------------ flow analysis
  /** Can execution fall off the end of this statement? (JLS "can complete normally", simplified.) */
  private canComplete(s: A.Stmt): boolean {
    switch (s.kind) {
      case "return":
      case "throw":
        return false;
      case "break":
      case "continue":
        return false;
      case "block":
        return s.body.every((x) => this.canComplete(x));
      case "if":
        return s.else === null || this.canComplete(s.then) || this.canComplete(s.else);
      case "while":
        return !this.isTrue(s.cond) || this.hasBreak(s.body);
      case "do":
        return (this.canComplete(s.body) && !this.isTrue(s.cond)) || this.hasBreak(s.body);
      case "for":
        return (s.cond !== null && !this.isTrue(s.cond)) || this.hasBreak(s.body);
      case "labeled":
        return this.canComplete(s.body) || this.hasBreak(s.body, s.label);
      case "try":
        return s.fin && !this.canComplete(s.fin) ? false : this.canComplete(s.body) || s.catches.some((c) => this.canComplete(c.body));
      case "switch": {
        const hasDefault = s.cases.some((c) => c.labels === null);
        if (!hasDefault) return true;
        if (s.cases.some((c) => c.body.some((x) => this.hasBreak(x)))) return true;
        const last = s.cases[s.cases.length - 1];
        if (s.cases.some((c) => c.arrow)) return s.cases.some((c) => c.body.every((x) => this.canComplete(x)));
        return !last || last.body.every((x) => this.canComplete(x));
      }
      default:
        return true;
    }
  }

  private isTrue(e: A.Expr): boolean {
    return e.kind === "lit" && e.value === true;
  }

  /** Does `s` contain a break that leaves the enclosing loop (or the labeled statement)? */
  private hasBreak(s: A.Stmt, label?: string): boolean {
    const walk = (x: A.Stmt, inner: boolean): boolean => {
      switch (x.kind) {
        case "break":
          return label ? x.label === label : !inner && x.label === null;
        case "block":
          return x.body.some((y) => walk(y, inner));
        case "if":
          return walk(x.then, inner) || (x.else !== null && walk(x.else, inner));
        case "while":
        case "do":
        case "for":
        case "foreach":
          return walk(x.body, true);
        case "labeled":
          return walk(x.body, inner);
        case "switch":
          return x.cases.some((c) => c.body.some((y) => walk(y, true)));
        case "try":
          return walk(x.body, inner) || x.catches.some((c) => walk(c.body, inner)) || (x.fin !== null && walk(x.fin, inner));
        default:
          return false;
      }
    };
    return walk(s, false);
  }

  private unreachableCheck(stmts: readonly A.Stmt[]): string {
    for (let i = 0; i + 1 < stmts.length; i++) {
      const s = stmts[i]!;
      if (!this.canComplete(s) && s.kind !== "labeled") fail("unreachable statement", stmts[i + 1]!, s.kind === "return" ? "Nothing after a return statement can run." : undefined);
    }
    return "";
  }

  // ------------------------------------------------------------ scopes
  private lookupLocal(ctx: Ctx, name: string): Local | undefined {
    for (let i = ctx.scopes.length - 1; i >= 0; i--) {
      const l = ctx.scopes[i]!.get(name);
      if (l) return l;
    }
    return undefined;
  }

  private declareLocal(ctx: Ctx, name: string, type: JType, isFinal: boolean, at: { line: number; col?: number }): string {
    if (this.lookupLocal(ctx, name)) fail(`variable ${name} is already defined in ${ctx.where}`, at);
    const js = jsName(name);
    ctx.scopes[ctx.scopes.length - 1]!.set(name, { name, js, type, isFinal });
    return js;
  }

  private withScope<T>(ctx: Ctx, fn: () => T): T {
    ctx.scopes.push(new Map());
    try {
      return fn();
    } finally {
      ctx.scopes.pop();
    }
  }

  private varsThunk(ctx: Ctx): string {
    const parts: string[] = [];
    if (!ctx.isStatic) parts.push(`["this", () => this, ${q(ctx.cls.name)}]`);
    for (const scope of ctx.scopes) for (const l of scope.values()) parts.push(`[${q(l.name)}, () => ${l.js}, ${q(Ty.typeStr(l.type))}]`);
    return `() => [${parts.join(", ")}]`;
  }

  private step(s: { line: number }, ctx: Ctx): string {
    return ctx.traced ? `$$s(${s.line}, ${this.varsThunk(ctx)});` : "";
  }

  // ------------------------------------------------------------ statements
  private block(stmts: readonly A.Stmt[], ctx: Ctx): string {
    this.unreachableCheck(stmts);
    return this.withScope(ctx, () => stmts.map((s) => this.stmt(s, ctx)).join("\n"));
  }

  private slot(s: A.Stmt, ctx: Ctx): string {
    if (s.kind === "local") fail("variable declaration not allowed here", s, "Put the declaration inside { braces }.");
    return `{ ${s.kind === "block" ? this.block(s.body, ctx) : this.withScope(ctx, () => this.stmt(s, ctx))} }`;
  }

  private cond(e: A.Expr, ctx: Ctx): string {
    const r = this.expr(e, ctx, T.boolean);
    if (!Ty.isBool(r.type) && r.type.k !== "any") fail(`incompatible types: ${Ty.typeStr(r.type)} cannot be converted to boolean`, e, e.kind === "assign" && e.op === "=" ? "Did you mean == (comparison) instead of = (assignment)?" : undefined);
    return Ty.isBoxed(r.type) ? `$$rt.u(${r.code}, ${q(r.text)}, "Boolean")` : r.code;
  }

  stmt(s: A.Stmt, ctx: Ctx): string {
    switch (s.kind) {
      case "block":
        return `{ ${this.block(s.body, ctx)} }`;
      case "empty":
        return "";
      case "local": {
        const step = this.step(s, ctx);
        const parts: string[] = [];
        for (const d of s.decls) {
          let type: JType;
          let init: string | null = null;
          if (s.type === "var") {
            if (!d.init) fail("cannot infer type for local variable " + d.name, d, "'var' needs an initializer.");
            if (d.init!.kind === "arrayinit") fail("cannot infer type for local variable " + d.name, d, "Array initializer needs an explicit target type.");
            const r = this.expr(d.init as A.Expr, ctx);
            if (r.type.k === "null") fail(`cannot infer type for local variable ${d.name}`, d, "variable initializer is 'null'");
            type = r.type;
            init = r.code;
          } else {
            type = this.resolveType(d.dims ? { ...s.type, dims: s.type.dims + d.dims } : s.type, ctx.tvars);
            if (d.init) init = this.initializer(d.init, type, ctx, d);
          }
          const js = this.declareLocal(ctx, d.name, type, s.isFinal, d);
          parts.push(init === null ? `let ${js};` : `let ${js} = ${init};`);
        }
        return `${step} ${parts.join(" ")}`;
      }
      case "expr": {
        const r = this.expr(s.expr, ctx);
        return `${this.step(s, ctx)} ${r.code};`;
      }
      case "if": {
        const c = this.cond(s.cond, ctx);
        return `${this.step(s, ctx)} if ($$c(${c})) ${this.slot(s.then, ctx)}${s.else ? ` else ${this.slot(s.else, ctx)}` : ""}`;
      }
      case "while": {
        const c = this.cond(s.cond, ctx);
        const test = ctx.traced ? `(${this.step(s, ctx).slice(0, -1)}, $$c(${c}))` : c;
        return `while (${test}) ${this.slot(s.body, ctx)}`;
      }
      case "do": {
        const body = this.slot(s.body, ctx);
        const c = this.cond(s.cond, ctx);
        const test = ctx.traced ? `(${this.step({ line: s.condLine }, ctx).slice(0, -1)}, $$c(${c}))` : c;
        return `do ${body} while (${test});`;
      }
      case "for":
        return this.withScope(ctx, () => {
          let init = "";
          if (s.init && !Array.isArray(s.init)) {
            const lv = this.stmt(s.init as A.LocalVar, { ...ctx, traced: false });
            init = lv.trim().replace(/;\s*let /g, ", ").replace(/;$/, "");
          } else if (s.init) init = (s.init as readonly A.Expr[]).map((e) => this.expr(e, ctx).code).join(", ");
          const c = s.cond ? this.cond(s.cond, ctx) : "true";
          const test = ctx.traced ? `(${this.step(s, ctx).slice(0, -1)}, $$c(${c}))` : c;
          const updCode = s.update.map((e) => this.expr(e, ctx).code).join(", ");
          const upd = ctx.traced && updCode ? `(${this.step(s, ctx).slice(0, -1)}, ${updCode})` : updCode;
          return `for (${init}; ${test}; ${upd}) ${this.slot(s.body, ctx)}`;
        });
      case "foreach":
        return this.withScope(ctx, () => {
          const coll = this.expr(s.iterable, ctx);
          const elem = Ty.iterElem(coll.type);
          if (!elem) {
            const hint = Ty.isString(coll.type)
              ? "Strings aren't Iterable: loop over s.toCharArray() instead."
              : coll.type.k === "class" && Ty.lineage(coll.type.n).includes("Map")
                ? "Maps aren't Iterable: loop over map.keySet(), map.values() or map.entrySet()."
                : undefined;
            fail(`for-each not applicable to expression type\n  required: array or java.lang.Iterable\n  found:    ${Ty.typeStr(coll.type)}`, s.iterable, hint);
          }
          const declared = s.type === "var" ? elem! : this.resolveType(s.type, ctx.tvars);
          const t = `$$e${this.tmp++}`;
          const conv = this.conv({ code: t, type: elem!, text: `element of ${coll.text}` }, declared, s, "assignment");
          const js = this.declareLocal(ctx, s.name, declared, false, s);
          return `for (const ${t} of $$rt.iter($$rt.nn(${coll.code}, "iterate", ${q(coll.text)}))) { let ${js} = ${conv}; ${this.step(s, ctx)} ${this.slot(s.body, ctx)} }`;
        });
      case "return": {
        const step = this.step(s, ctx);
        if (ctx.ret === null) {
          // lambda
          return s.value ? `${step} return ${this.expr(s.value, ctx).code};` : `${step} return;`;
        }
        if (ctx.ret.k === "void") {
          if (s.value) fail("incompatible types: unexpected return value", s.value, ctx.isCtor ? "Constructors don't return values." : "This method is void, so it can't return a value.");
          return ctx.traced ? `${step} return $$r(${s.line}, undefined);` : "return;";
        }
        if (!s.value) fail("missing return value", s, `This method must return ${article(Ty.typeStr(ctx.ret))}.`);
        const v = this.conv(this.expr(s.value!, ctx, ctx.ret), ctx.ret, s.value!, "return");
        return ctx.traced ? `${step} return $$r(${s.line}, ${v});` : `return ${v};`;
      }
      case "break":
      case "continue":
        return `${this.step(s, ctx)} ${s.kind}${s.label ? " " + s.label : ""};`;
      case "throw": {
        const r = this.expr(s.value, ctx);
        if (r.type.k === "class" && !Ty.isExceptionClass(r.type.n) && r.type.n !== "Object") fail(`incompatible types: ${Ty.typeStr(r.type)} cannot be converted to Throwable`, s.value);
        return `${this.step(s, ctx)} throw $$rt.thrw(${r.code}, ${q(r.text)});`;
      }
      case "try": {
        const body = `{ ${this.block(s.body.body, ctx)} }`;
        let out = `try ${body}`;
        if (s.catches.length) {
          const e = `$$x${this.tmp++}`;
          const branches = s.catches.map((c) => {
            for (const t of c.types) {
              if (!Ty.isExceptionClass(t.name)) fail(`cannot find symbol\n  symbol:   class ${t.name}`, t);
              if (UTIL.has(t.name) && !this.imported(t.name)) this.missingImport(t.name, t);
            }
            return this.withScope(ctx, () => {
              const js = this.declareLocal(ctx, c.name, Ty.cls(c.types.length === 1 ? c.types[0]!.name : "Exception"), false, c);
              return `if ($$rt.isa(${e}, ${q(c.types.map((t) => t.name))})) { let ${js} = ${e}; ${this.block(c.body.body, ctx)} }`;
            });
          });
          out += ` catch ($$raw) { const ${e} = $$rt.jex($$raw); ${branches.join(" else ")} else { throw ${e}; } }`;
        }
        if (s.fin) out += ` finally { ${this.block(s.fin.body, ctx)} }`;
        return out;
      }
      case "switch": {
        const subj = this.expr(s.subject, ctx);
        const st = Ty.unboxed(subj.type);
        if (!(Ty.isIntegral(st) || Ty.isString(st) || st.k === "any")) fail(`patterns in switch statements are a preview feature`, s.subject, `Switch works on int, char and String values here; found ${Ty.typeStr(subj.type)}.`);
        const subjCode = Ty.isBoxed(subj.type) ? `$$rt.u(${subj.code}, ${q(subj.text)}, ${q((subj.type as { n: string }).n)})` : Ty.isString(subj.type) ? `$$rt.nn(${subj.code}, "switch", ${q(subj.text)})` : subj.code;
        const seen = new Set<string>();
        const cases = this.withScope(ctx, () =>
          s.cases
            .map((c) => {
              const labels =
                c.labels === null
                  ? ["default:"]
                  : c.labels.map((l) => {
                      const r = this.expr(l, ctx, st);
                      const code = Ty.isPrim(st) && !Ty.isPrim(st, "char") && Ty.isPrim(r.type, "char") ? `${(r.constVal as string)?.charCodeAt(0) ?? `$$rt.ord(${r.code})`}` : Ty.isPrim(st, "char") && Ty.isPrim(r.type, "int") && typeof r.constVal === "number" ? q(String.fromCharCode(r.constVal)) : r.code;
                      if (seen.has(code)) fail("duplicate case label", l);
                      seen.add(code);
                      return `case ${code}:`;
                    });
              this.unreachableCheck(c.body);
              const body = c.body.map((b) => this.stmt(b, ctx)).join("\n");
              return `${labels.join(" ")} ${c.arrow ? `{ ${body} break; }` : body}`;
            })
            .join("\n"),
        );
        return `${this.step(s, ctx)} switch (${subjCode}) {\n${cases}\n}`;
      }
      case "labeled":
        return `${s.label}: ${["while", "do", "for", "foreach"].includes(s.body.kind) ? this.stmt(s.body, ctx) : this.slot(s.body, ctx)}`;
      case "ctorcall":
        return fail(`call to ${s.target} must be first statement in constructor`, s);
    }
  }

  // ------------------------------------------------------------ conversions
  /** Unboxes / char-to-number so the code yields a JS number for arithmetic. */
  private num(r: R): string {
    const t = r.type;
    if (Ty.isBoxed(t)) {
      const b = (t as { n: string }).n;
      const u = `$$rt.u(${r.code}, ${q(r.text)}, ${q(b)})`;
      return b === "Character" ? `$$rt.ord(${u})` : u;
    }
    if (Ty.isPrim(t, "char")) return typeof r.constVal === "string" ? String(r.constVal.charCodeAt(0)) : `$$rt.ord(${r.code})`;
    return r.code;
  }

  /** Implicit conversion for assignment, arguments and returns, with javac's errors. */
  private conv(r: R, to: JType, at: { line: number; col?: number }, _what: "assignment" | "argument" | "return"): string {
    const from = r.type;
    if (to.k === "any" || from.k === "any") {
      if (to.k === "prim" && to.n !== "char" && Ty.isPrim(from, "char")) return `$$rt.ord(${r.code})`;
      return r.code;
    }
    if (!Ty.assignable(from, to, new Set(this.classes.keys()), typeof r.constVal === "number" ? r.constVal : undefined)) {
      const f = Ty.unboxed(from);
      if (to.k === "prim" && f.k === "prim" && f.n !== "boolean" && to.n !== "boolean")
        fail(`incompatible types: possible lossy conversion from ${f.n} to ${to.n}`, at, `Add a cast if you mean it, e.g. (${to.n}) ${/\s/.test(r.text) ? `(${r.text})` : r.text}.`);
      const hint =
        Ty.isString(to) && Ty.isPrim(from, "char")
          ? "A char is not a String: use String.valueOf(c) or \"\" + c."
          : Ty.isPrim(to, "char") && Ty.isString(from)
            ? "A String is not a char: use s.charAt(0), and single quotes for char literals ('a')."
            : Ty.isString(from) && to.k === "prim" && to.n === "int"
              ? "Convert text to a number with Integer.parseInt(s)."
              : to.k === "prim" && from.k === "class" && !Ty.isBoxed(from)
                ? undefined
                : undefined;
      fail(`incompatible types: ${Ty.typeStr(from)} cannot be converted to ${Ty.typeStr(to)}`, at, hint);
    }
    if (to.k === "prim") {
      let code = r.code;
      let f: JType = from;
      if (Ty.isBoxed(from)) {
        code = `$$rt.u(${code}, ${q(r.text)}, ${q((from as { n: string }).n)})`;
        f = Ty.unboxed(from);
      }
      if (Ty.isPrim(f, "char") && to.n !== "char") return typeof r.constVal === "string" ? String(r.constVal.charCodeAt(0)) : `$$rt.ord(${code})`;
      if (to.n === "char" && Ty.isPrim(f) && !Ty.isPrim(f, "char")) return typeof r.constVal === "number" ? q(String.fromCharCode(r.constVal)) : `$$rt.chr(${code})`;
      return code;
    }
    if (Ty.isBoxed(to) && (to as { n: string }).n === "Character" && Ty.isPrim(from, "int")) return typeof r.constVal === "number" ? q(String.fromCharCode(r.constVal)) : `$$rt.chr(${r.code})`;
    return r.code;
  }

  /** Explicit or compound-assignment narrowing: (int) 3.7, (char) (c + 1). */
  private narrow(code: string, from: JType, to: JType): string {
    const f = Ty.unboxed(from);
    if (to.k !== "prim" || f.k !== "prim" || f.n === to.n) return code;
    switch (to.n) {
      case "int":
        if (f.n === "char") return `$$rt.ord(${code})`;
        if (f.n === "double" || f.n === "float") return `$$rt.d2i(${code})`;
        if (f.n === "long") return `$$rt.l2i(${code})`;
        return code;
      case "long":
        if (f.n === "char") return `$$rt.ord(${code})`;
        if (f.n === "double" || f.n === "float") return `$$rt.d2l(${code})`;
        return code;
      case "char":
        return `$$rt.chr(${f.n === "double" || f.n === "float" ? `$$rt.d2i(${code})` : code})`;
      case "short":
        return `((${this.narrow(code, f, T.int)}) << 16 >> 16)`;
      case "byte":
        return `((${this.narrow(code, f, T.int)}) << 24 >> 24)`;
      case "double":
        return f.n === "char" ? `$$rt.ord(${code})` : code;
      case "float":
        return `Math.fround(${f.n === "char" ? `$$rt.ord(${code})` : code})`;
      case "boolean":
        return code;
    }
  }

  // ------------------------------------------------------------ expressions
  expr(e: A.Expr, ctx: Ctx, expected?: JType): R {
    const r = this.exprInner(e, ctx, expected);
    if (r.ref && !(e.kind === "name" || e.kind === "field")) return r;
    return r;
  }

  private value(e: A.Expr, ctx: Ctx, expected?: JType): R {
    const r = this.expr(e, ctx, expected);
    if (r.ref) fail(`cannot find symbol\n  symbol:   variable ${r.ref.name}`, e, `${r.ref.name} is a class; did you mean to create an object with new ${r.ref.name}(...)?`);
    if (r.type.k === "void") fail("'void' type not allowed here", e, `${text(e)} doesn't return a value.`);
    return r;
  }

  private exprInner(e: A.Expr, ctx: Ctx, expected?: JType): R {
    const t = text(e);
    switch (e.kind) {
      case "lit":
        switch (e.type) {
          case "int":
          case "long":
            return { code: String(e.value), type: e.type === "int" ? T.int : T.long, text: t, constVal: e.value as number };
          case "double":
          case "float":
            return { code: String(e.value), type: e.type === "double" ? T.double : T.float, text: t, constVal: e.value as number };
          case "char":
            return { code: q(e.value), type: T.char, text: t, constVal: e.value as string };
          case "String":
            return { code: q(e.value), type: T.string, text: t, constVal: e.value as string };
          case "boolean":
            return { code: String(e.value), type: T.boolean, text: t, constVal: e.value as boolean };
          case "null":
            return { code: "null", type: T.null, text: t };
        }
        break;
      case "this":
        if (ctx.isStatic) fail("non-static variable this cannot be referenced from a static context", e);
        return { code: "this", type: Ty.cls(ctx.cls.name), text: "this" };
      case "name":
        return this.name(e, ctx);
      case "field":
        return this.field(e, ctx);
      case "index": {
        const a = this.value(e.target, ctx);
        if (a.type.k !== "array" && a.type.k !== "any") fail(`array required, but ${Ty.typeStr(a.type)} found`, e, Ty.isString(a.type) ? "Use s.charAt(i) to read a character of a String." : a.type.k === "class" && Ty.lineage(a.type.n).includes("List") ? "Use list.get(i) to read an element of a List." : undefined);
        const i = this.value(e.index, ctx);
        this.requireIndex(i, e.index);
        return { code: `$$rt.ag(${a.code}, ${this.num(i)}, ${q(a.text)})`, type: a.type.k === "array" ? a.type.of : T.any, text: t };
      }
      case "call":
        return this.call(e, ctx);
      case "new":
        return this.newObj(e, ctx, expected);
      case "newarray": {
        const elem = this.resolveType(e.elem, ctx.tvars);
        const type = Ty.arr(elem, e.dims);
        if (e.init) return { code: this.arrayInit(e.init, type, ctx), type, text: t };
        const sizes = e.sizes.map((s) => {
          const r = this.value(s, ctx);
          this.requireIndex(r, s, "array size");
          return this.num(r);
        });
        return { code: `$$rt.newArray(${q(Ty.typeStr(elem))}, [${sizes.join(", ")}], ${e.dims})`, type, text: t };
      }
      case "arrayinit":
        if (!expected || expected.k !== "array") fail("illegal start of expression", e, "Array initializers like {1, 2} only work in declarations; use new int[]{1, 2}.");
        return { code: this.arrayInit(e, expected!, ctx), type: expected!, text: t };
      case "unary":
        return this.unary(e, ctx);
      case "incdec":
        return this.incdec(e, ctx);
      case "binary":
        return this.binary(e, ctx);
      case "assign":
        return this.assign(e, ctx);
      case "cond": {
        const c = this.cond(e.test, ctx);
        const a = this.value(e.then, ctx, expected);
        const b = this.value(e.else, ctx, expected);
        let type: JType;
        if (Ty.typeStr(a.type) === Ty.typeStr(b.type)) type = a.type;
        else if (Ty.isNumeric(a.type) && Ty.isNumeric(b.type)) type = Ty.promote(a.type, b.type);
        else if (a.type.k === "null") type = Ty.boxed(b.type);
        else if (b.type.k === "null") type = Ty.boxed(a.type);
        else if (Ty.isBool(a.type) && Ty.isBool(b.type)) type = T.boolean;
        else type = expected ?? T.any;
        const ca = type.k === "prim" && Ty.isNumeric(type) ? this.narrow(this.num(a), Ty.promoteUnary(a.type), type) : a.code;
        const cb = type.k === "prim" && Ty.isNumeric(type) ? this.narrow(this.num(b), Ty.promoteUnary(b.type), type) : b.code;
        return { code: `(${c} ? ${ca} : ${cb})`, type, text: t };
      }
      case "cast":
        return this.castExpr(e, ctx);
      case "instanceof": {
        const r = this.value(e.expr, ctx);
        if (e.bind) fail("Pattern matching in instanceof", e, undefined, "unsupported");
        const user = this.classes.get(e.type.name);
        if (Ty.isPrim(r.type)) fail(`unexpected type\n  required: reference\n  found:    ${Ty.typeStr(r.type)}`, e.expr);
        return { code: user ? `(${r.code} instanceof ${user.js})` : `$$rt.instof(${r.code}, ${q(e.type.name)})`, type: T.boolean, text: t };
      }
      case "lambda":
        return this.lambda(e, ctx, expected);
      case "methodref":
        return this.methodRef(e, ctx);
    }
    return fail("illegal start of expression", e);
  }

  private requireIndex(r: R, at: A.Expr, what = "array index") {
    const u = Ty.unboxed(r.type);
    if (r.type.k === "any") return;
    if (u.k !== "prim" || !["int", "char", "short", "byte"].includes(u.n)) {
      if (u.k === "prim" && (u.n === "long" || u.n === "double" || u.n === "float")) fail(`incompatible types: possible lossy conversion from ${u.n} to int`, at, `An ${what} must be an int.`);
      fail(`incompatible types: ${Ty.typeStr(r.type)} cannot be converted to int`, at, `An ${what} must be an int.`);
    }
  }

  private arrayInit(init: A.ArrayInit, type: JType, ctx: Ctx): string {
    if (type.k !== "array") return fail(`illegal initializer for ${Ty.typeStr(type)}`, init);
    const elem = type.of;
    const items = init.items.map((it) => (it.kind === "arrayinit" ? this.arrayInit(it, elem, ctx) : this.conv(this.value(it, ctx, elem), elem, it, "assignment")));
    return `$$rt.tag([${items.join(", ")}], ${q(Ty.typeStr(elem))})`;
  }

  // ---- names and fields
  private findField(cls: ClassInfo, name: string): { f: FieldInfo; owner: ClassInfo } | null {
    for (let c: ClassInfo | null = cls; c; c = c.outer) {
      const f = c.fields.get(name);
      if (f) return { f, owner: c };
    }
    return null;
  }

  private name(e: A.Name, ctx: Ctx): R {
    const l = this.lookupLocal(ctx, e.name);
    if (l) return { code: l.js, type: l.type, text: e.name };
    const found = this.findField(ctx.cls, e.name);
    if (found) {
      const { f, owner } = found;
      if (f.isStatic) return { code: `${owner.js}.${jsName(f.name)}`, type: f.type, text: e.name };
      if (owner !== ctx.cls) fail(`non-static variable ${e.name} cannot be referenced from a static context`, e, undefined, "unsupported");
      if (ctx.isStatic) fail(`non-static variable ${e.name} cannot be referenced from a static context`, e, `${e.name} belongs to each ${ctx.cls.name} object. Make it static, or use it through an object.`);
      return { code: `this.${jsName(f.name)}`, type: f.type, text: e.name };
    }
    const user = this.classes.get(e.name);
    if (user) return { code: user.js, type: T.any, text: e.name, ref: { kind: "user", name: e.name, info: user } };
    if (e.name === "java" || e.name === "javax") return { code: "null", type: T.any, text: e.name, ref: { kind: "pkg", name: e.name } };
    if (LANG_STATIC.has(e.name) || STATIC_FIELDS[e.name] || Ty.LIB_CLASSES[e.name]) {
      if (!this.imported(e.name)) this.missingImport(e.name, e);
      return { code: `$$rt.L.${e.name}`, type: T.any, text: e.name, ref: { kind: "lib", name: e.name } };
    }
    return fail(`cannot find symbol\n  symbol:   variable ${e.name}`, e, this.nameHint(e.name, ctx));
  }

  private nameHint(name: string, ctx: Ctx): string | undefined {
    const all = [...ctx.scopes.flatMap((s) => [...s.keys()]), ...ctx.cls.fields.keys()];
    const close = all.find((n) => n.toLowerCase() === name.toLowerCase());
    if (close) return `Did you mean ${close}? Java is case-sensitive.`;
    if (name === "string") return "Did you mean String?";
    if (["True", "TRUE", "False", "FALSE"].includes(name)) return `Java writes booleans in lower case: ${name.toLowerCase()}.`;
    if (["None", "nil", "NULL", "Null", "undefined"].includes(name)) return "Java's empty reference is null.";
    return "Declare it first, e.g. int " + name + " = 0;";
  }

  private field(e: A.Field, ctx: Ctx): R {
    const t = text(e);
    const target = this.expr(e.target, ctx);
    if (target.ref?.kind === "pkg") {
      // java.util.Arrays.sort(...): a fully qualified class name needs no import.
      if (LANG_STATIC.has(e.name) || STATIC_FIELDS[e.name] || Ty.LIB_CLASSES[e.name]) return { code: `$$rt.L.${e.name}`, type: T.any, text: t, ref: { kind: "lib", name: e.name } };
      return { code: "null", type: T.any, text: t, ref: { kind: "pkg", name: `${target.ref.name}.${e.name}` } };
    }
    if (target.ref) {
      if (target.ref.kind === "user") {
        const info = target.ref.info!;
        const nested = this.classes.get(e.name);
        if (nested && nested.outer === info) return { code: nested.js, type: T.any, text: t, ref: { kind: "user", name: nested.name, info: nested } };
        const f = info.fields.get(e.name);
        if (!f) fail(`cannot find symbol\n  symbol:   variable ${e.name}\n  location: class ${info.name}`, e);
        if (!f!.isStatic) fail(`non-static variable ${e.name} cannot be referenced from a static context`, e);
        return { code: `${info.js}.${jsName(e.name)}`, type: f!.type, text: t };
      }
      const lib = target.ref.name;
      if (lib === "Map" && e.name === "Entry") return { code: "null", type: T.any, text: t, ref: { kind: "lib", name: "Map.Entry" } };
      const ft = STATIC_FIELDS[lib]?.[e.name];
      if (!ft) fail(`cannot find symbol\n  symbol:   variable ${e.name}\n  location: class ${lib}`, e);
      return { code: `$$rt.L.${lib}.${e.name}`, type: ft!, text: t };
    }
    const tt = target.type;
    if (tt.k === "prim") fail(`${tt.n} cannot be dereferenced`, e);
    if (tt.k === "array") {
      if (e.name !== "length") fail(`cannot find symbol\n  symbol:   variable ${e.name}`, e, "Arrays only have a length field.");
      return { code: `$$rt.nn(${target.code}, "length", ${q(target.text)}).length`, type: T.int, text: t };
    }
    if (tt.k === "class") {
      const user = this.classes.get(tt.n);
      if (user) {
        const f = user.fields.get(e.name);
        if (!f) fail(`cannot find symbol\n  symbol:   variable ${e.name}\n  location: class ${user.name}`, e, user.methods.has(e.name) ? `${e.name} is a method: call it with ${e.name}(...).` : undefined);
        if (f!.isStatic) return { code: `${user.js}.${jsName(e.name)}`, type: f!.type, text: t };
        return { code: target.code === "this" ? `this.${jsName(e.name)}` : `$$rt.nn(${target.code}, ${q(`field:${e.name}`)}, ${q(target.text)}).${jsName(e.name)}`, type: this.substitute(f!.type, user, tt), text: t };
      }
      if (e.name === "length") fail(`cannot find symbol\n  symbol:   variable length\n  location: ${Ty.typeStr(tt)}`, e, Ty.isString(tt) ? "Strings use the method length(): s.length()." : Ty.lineage(tt.n).includes("Collection") || Ty.lineage(tt.n).includes("Map") ? "Collections use size(): list.size()." : undefined);
      fail(`cannot find symbol\n  symbol:   variable ${e.name}\n  location: ${Ty.typeStr(tt)}`, e);
    }
    return { code: `$$rt.nn(${target.code}, ${q(`field:${e.name}`)}, ${q(target.text)}).${jsName(e.name)}`, type: T.any, text: t };
  }

  /** Field type of a generic user class instance (Node<Integer>.val → Integer). */
  private substitute(t: JType, user: ClassInfo, inst: JType): JType {
    if (t.k !== "any" || !t.n || inst.k !== "class") return t;
    const idx = user.decl.typeParams.indexOf(t.n);
    return idx >= 0 ? (inst.args[idx] ?? T.any) : t;
  }

  // ---- operators
  private unary(e: A.Unary, ctx: Ctx): R {
    const r = this.value(e.expr, ctx);
    const t = text(e);
    switch (e.op) {
      case "!":
        if (!Ty.isBool(r.type) && r.type.k !== "any") fail(`bad operand type ${Ty.typeStr(r.type)} for unary operator '!'`, e);
        return { code: `!${Ty.isBoxed(r.type) ? `$$rt.u(${r.code}, ${q(r.text)}, "Boolean")` : r.code}`, type: T.boolean, text: t, ...(typeof r.constVal === "boolean" ? { constVal: !r.constVal } : {}) };
      case "-":
      case "+": {
        if (!Ty.isNumeric(r.type) && r.type.k !== "any") fail(`bad operand type ${Ty.typeStr(r.type)} for unary operator '${e.op}'`, e);
        const type = r.type.k === "any" ? T.any : Ty.promoteUnary(r.type);
        if (typeof r.constVal === "number" || (typeof r.constVal === "string" && Ty.isPrim(r.type, "char"))) {
          const v = typeof r.constVal === "string" ? r.constVal.charCodeAt(0) : r.constVal;
          const nv = e.op === "-" ? -v : v;
          return { code: `(${nv})`, type, text: t, constVal: nv };
        }
        if (e.op === "+") return { code: this.num(r), type, text: t };
        return { code: Ty.isPrim(type, "int") ? `((-${this.num(r)}) | 0)` : `(-${this.num(r)})`, type, text: t };
      }
      case "~": {
        if (!Ty.isIntegral(r.type) && r.type.k !== "any") fail(`bad operand type ${Ty.typeStr(r.type)} for unary operator '~'`, e);
        const type = Ty.promoteUnary(r.type);
        return { code: Ty.isPrim(type, "long") ? `$$rt.lop.not(${this.num(r)})` : `(~${this.num(r)})`, type, text: t };
      }
    }
    return fail(`illegal unary operator ${e.op}`, e);
  }

  /** Arithmetic on already-typed operands, returning code of the promoted type. */
  private arith(op: string, a: R, b: R, at: A.Expr): R {
    const t = `${a.text} ${op} ${b.text}`;
    if (op === "+" && (Ty.isString(a.type) || Ty.isString(b.type))) {
      const s = (r: R) => (Ty.isString(r.type) ? `$$rt.str(${r.code})` : `$$rt.str(${r.code}, ${q(Ty.typeStr(r.type))})`);
      if (a.type.k === "void" || b.type.k === "void") fail("'void' type not allowed here", at);
      return { code: `(${s(a)} + ${s(b)})`, type: T.string, text: t, ...(a.constVal !== undefined && b.constVal !== undefined && typeof a.constVal !== "boolean" && Ty.isString(a.type) && Ty.isString(b.type) ? { constVal: String(a.constVal) + String(b.constVal) } : {}) };
    }
    const anyT = a.type.k === "any" || b.type.k === "any";
    if (!anyT && (!Ty.isNumeric(a.type) || !Ty.isNumeric(b.type)))
      fail(`bad operand types for binary operator '${op}'\n  first type:  ${Ty.typeStr(a.type)}\n  second type: ${Ty.typeStr(b.type)}`, at, op === "-" && (Ty.isString(a.type) || Ty.isString(b.type)) ? "Only + works on Strings." : undefined);
    const type = anyT ? (a.type.k === "any" && b.type.k === "any" ? T.any : Ty.isNumeric(a.type) ? Ty.promoteUnary(a.type) : Ty.promoteUnary(b.type)) : Ty.promote(a.type, b.type);
    const x = this.num(a);
    const y = this.num(b);
    const n = type.k === "prim" ? type.n : "any";
    let code: string;
    switch (op) {
      case "+":
        code = n === "int" ? `((${x} + ${y}) | 0)` : `(${x} + ${y})`;
        break;
      case "-":
        code = n === "int" ? `((${x} - ${y}) | 0)` : `(${x} - ${y})`;
        break;
      case "*":
        code = n === "int" ? `Math.imul(${x}, ${y})` : `(${x} * ${y})`;
        break;
      case "/":
        code = n === "int" ? `$$rt.idiv(${x}, ${y})` : n === "long" ? `$$rt.ldiv(${x}, ${y})` : n === "any" ? `$$rt.dyndiv(${x}, ${y})` : `(${x} / ${y})`;
        break;
      case "%":
        code = n === "int" ? `$$rt.imod(${x}, ${y})` : n === "long" ? `$$rt.lmod(${x}, ${y})` : `(${x} % ${y})`;
        break;
      default:
        code = "0";
    }
    if (n === "float") code = `Math.fround(${code})`;
    if (n === "int" && op === "/" && typeof b.constVal === "number" && b.constVal === 0) this.warnings.push({ line: at.line, message: "Division by zero: this will throw ArithmeticException." });
    return { code, type, text: t };
  }

  private bits(op: string, a: R, b: R, at: A.Expr): R {
    const t = `${a.text} ${op} ${b.text}`;
    if ((op === "&" || op === "|" || op === "^") && Ty.isBool(a.type) && Ty.isBool(b.type)) {
      return { code: `(!!(${a.code} ${op} ${b.code}))`, type: T.boolean, text: t };
    }
    const anyT = a.type.k === "any" || b.type.k === "any";
    if (!anyT && (!Ty.isIntegral(a.type) || !Ty.isIntegral(b.type))) fail(`bad operand types for binary operator '${op}'\n  first type:  ${Ty.typeStr(a.type)}\n  second type: ${Ty.typeStr(b.type)}`, at);
    const shift = op === "<<" || op === ">>" || op === ">>>";
    const type = shift ? Ty.promoteUnary(a.type) : anyT ? T.int : Ty.promote(a.type, b.type);
    const x = this.num(a);
    const y = this.num(b);
    if (Ty.isPrim(type, "long")) {
      const fn = { "&": "and", "|": "or", "^": "xor", "<<": "shl", ">>": "shr", ">>>": "ushr" }[op];
      return { code: `$$rt.lop.${fn}(${x}, ${y})`, type, text: t };
    }
    return { code: op === ">>>" ? `((${x} >>> ${y}) | 0)` : `(${x} ${op} ${y})`, type: T.int, text: t };
  }

  private binary(e: A.Binary, ctx: Ctx): R {
    const t = text(e);
    const op = e.op;
    if (op === "&&" || op === "||") {
      const a = this.value(e.left, ctx);
      const b = this.value(e.right, ctx);
      for (const r of [a, b]) if (!Ty.isBool(r.type) && r.type.k !== "any") fail(`bad operand types for binary operator '${op}'\n  first type:  ${Ty.typeStr(a.type)}\n  second type: ${Ty.typeStr(b.type)}`, e);
      const u = (r: R) => (Ty.isBoxed(r.type) ? `$$rt.u(${r.code}, ${q(r.text)}, "Boolean")` : r.code);
      return { code: `(${u(a)} ${op} ${u(b)})`, type: T.boolean, text: t };
    }
    const a = this.value(e.left, ctx);
    const b = this.value(e.right, ctx);
    switch (op) {
      case "+":
      case "-":
      case "*":
      case "/":
      case "%":
        return this.arith(op, a, b, e);
      case "&":
      case "|":
      case "^":
      case "<<":
      case ">>":
      case ">>>":
        return this.bits(op, a, b, e);
      case "<":
      case ">":
      case "<=":
      case ">=": {
        if (a.type.k !== "any" && b.type.k !== "any" && (!Ty.isNumeric(a.type) || !Ty.isNumeric(b.type)))
          fail(`bad operand types for binary operator '${op}'\n  first type:  ${Ty.typeStr(a.type)}\n  second type: ${Ty.typeStr(b.type)}`, e, Ty.isString(a.type) || Ty.isString(b.type) ? "Compare Strings with a.compareTo(b) < 0." : undefined);
        return { code: `(${this.num(a)} ${op} ${this.num(b)})`, type: T.boolean, text: t };
      }
      case "==":
      case "!=": {
        const js = op === "==" ? "===" : "!==";
        const an = Ty.isNumeric(a.type);
        const bn = Ty.isNumeric(b.type);
        if (an && bn && (a.type.k === "prim" || b.type.k === "prim")) return { code: `(${this.num(a)} ${js} ${this.num(b)})`, type: T.boolean, text: t };
        if (Ty.isPrim(a.type, "char") && Ty.isPrim(b.type, "char")) return { code: `(${a.code} ${js} ${b.code})`, type: T.boolean, text: t };
        const anyT = a.type.k === "any" || b.type.k === "any";
        const incompatible =
          !anyT &&
          ((Ty.isPrim(a.type) && !Ty.isPrim(b.type) && !Ty.isBoxed(b.type)) ||
            (Ty.isPrim(b.type) && !Ty.isPrim(a.type) && !Ty.isBoxed(a.type)) ||
            (Ty.isBool(a.type) !== Ty.isBool(b.type) && a.type.k === "prim" && b.type.k === "prim"));
        if (incompatible) fail(`bad operand types for binary operator '${op}'\n  first type:  ${Ty.typeStr(a.type)}\n  second type: ${Ty.typeStr(b.type)}`, e);
        if (Ty.isString(a.type) && Ty.isString(b.type) && a.type.k === "class") this.warnings.push({ line: e.line, message: `${t}: == checks whether two Strings are the same object. In real Java this is often false for equal text; use .equals().` });
        if (Ty.isBoxed(a.type) && Ty.isBoxed(b.type)) this.warnings.push({ line: e.line, message: `${t}: == on two ${Ty.typeStr(a.type)} objects compares references in Java (only small values are cached); use .equals().` });
        return { code: `(${a.code} ${js} ${b.code})`, type: T.boolean, text: t };
      }
    }
    return fail(`illegal operator ${op}`, e);
  }

  // ---- assignment
  private lvalue(e: A.Expr, ctx: Ctx): { type: JType; read: R; write: (v: string) => string; update: (fn: string, post: boolean) => string; isFinal?: boolean } {
    if (e.kind === "name") {
      const r = this.name(e, ctx);
      if (r.ref) fail(`cannot assign a value to class ${e.name}`, e);
      const local = this.lookupLocal(ctx, e.name);
      const tmp = "$$t";
      return {
        type: r.type,
        read: r,
        isFinal: local?.isFinal,
        write: (v) => `(${r.code} = ${v})`,
        update: (fn, post) => (post ? `((${tmp} = ${r.code}), ${r.code} = (${fn})(${tmp}), ${tmp})` : `(${r.code} = (${fn})(${r.code}))`),
      };
    }
    if (e.kind === "field") {
      const target = this.expr(e.target, ctx);
      const r = this.field(e, ctx);
      if (r.ref) fail(`cannot assign a value to class ${e.name}`, e);
      if (target.ref || target.code === "this" || r.code.startsWith("J$") || r.code.startsWith("$$rt.L.")) {
        if (r.code.startsWith("$$rt.L.")) fail(`cannot assign a value to final variable ${e.name}`, e);
        return {
          type: r.type,
          read: r,
          write: (v) => `(${r.code} = ${v})`,
          update: (fn, post) => (post ? `(($$t = ${r.code}), ${r.code} = (${fn})($$t), $$t)` : `(${r.code} = (${fn})(${r.code}))`),
        };
      }
      if (target.type.k === "array" && e.name === "length") fail("cannot assign a value to final variable length", e);
      return {
        type: r.type,
        read: r,
        write: (v) => `($$rt.nn(${target.code}, ${q(`assign:${e.name}`)}, ${q(target.text)}).${jsName(e.name)} = ${v})`,
        update: (fn, post) => `$$rt.fu(${target.code}, ${q(jsName(e.name))}, ${fn}, ${post}, ${q(target.text)})`,
      };
    }
    if (e.kind === "index") {
      const a = this.value(e.target, ctx);
      if (a.type.k !== "array" && a.type.k !== "any") fail(`array required, but ${Ty.typeStr(a.type)} found`, e, Ty.isString(a.type) ? "Strings can't be changed in place; build a new String or use a char[] / StringBuilder." : Ty.lineage((a.type as { n: string }).n ?? "").includes("List") ? "Use list.set(i, value) to change a List element." : undefined);
      const i = this.value(e.index, ctx);
      this.requireIndex(i, e.index);
      const type = a.type.k === "array" ? a.type.of : T.any;
      return {
        type,
        read: { code: `$$rt.ag(${a.code}, ${this.num(i)}, ${q(a.text)})`, type, text: text(e) },
        write: (v) => `$$rt.as(${a.code}, ${this.num(i)}, ${v}, ${q(a.text)})`,
        update: (fn, post) => `$$rt.au(${a.code}, ${this.num(i)}, ${fn}, ${post}, ${q(a.text)})`,
      };
    }
    return fail("unexpected type\n  required: variable\n  found:    value", e);
  }

  private assign(e: A.Assign, ctx: Ctx): R {
    const lv = this.lvalue(e.target, ctx);
    if (lv.isFinal) fail(`cannot assign a value to final variable ${text(e.target)}`, e);
    const t = text(e);
    if (e.op === "=") {
      const v = this.expr(e.value, ctx, lv.type);
      if (v.ref) return this.value(e.value, ctx);
      return { code: lv.write(this.conv(v, lv.type, e.value, "assignment")), type: lv.type, text: t };
    }
    const op = e.op.slice(0, -1);
    const v = this.value(e.value, ctx);
    const old: R = { code: "$$o", type: lv.type, text: text(e.target) };
    let res: R;
    if (op === "+" && Ty.isString(lv.type)) res = this.arith("+", old, v, e);
    else if (["&", "|", "^", "<<", ">>", ">>>"].includes(op)) res = this.bits(op, old, v, e);
    else res = this.arith(op, old, v, e);
    const fn = `($$o) => ${this.narrow(res.code, res.type, Ty.unboxed(lv.type))}`;
    return { code: lv.update(fn, false), type: lv.type, text: t };
  }

  private incdec(e: A.IncDec, ctx: Ctx): R {
    const lv = this.lvalue(e.target, ctx);
    if (lv.isFinal) fail(`cannot assign a value to final variable ${text(e.target)}`, e);
    if (!Ty.isNumeric(lv.type) && lv.type.k !== "any") fail(`bad operand type ${Ty.typeStr(lv.type)} for unary operator '${e.op}'`, e);
    const old: R = { code: "$$o", type: lv.type, text: text(e.target) };
    const res = this.arith(e.op === "++" ? "+" : "-", old, { code: "1", type: T.int, text: "1", constVal: 1 }, e);
    const fn = `($$o) => ${this.narrow(res.code, res.type, Ty.unboxed(lv.type))}`;
    return { code: lv.update(fn, !e.prefix), type: lv.type, text: text(e) };
  }

  private castExpr(e: A.Cast, ctx: Ctx): R {
    const to = this.resolveType(e.type, ctx.tvars);
    const r = this.value(e.expr, ctx, to);
    const t = text(e);
    const from = r.type;
    if (to.k === "prim") {
      const f = Ty.unboxed(from);
      if (from.k === "any") return { code: to.n === "char" ? r.code : this.narrow(`$$rt.num(${r.code})`, T.double, to), type: to, text: t };
      if (f.k !== "prim" || (f.n === "boolean") !== (to.n === "boolean")) fail(`incompatible types: ${Ty.typeStr(from)} cannot be converted to ${to.n}`, e, Ty.isString(from) ? "Use Integer.parseInt(s) to turn text into a number." : undefined);
      const code = Ty.isBoxed(from) ? `$$rt.u(${r.code}, ${q(r.text)}, ${q((from as { n: string }).n)})` : r.code;
      return { code: this.narrow(code, f, to), type: to, text: t };
    }
    if (Ty.isPrim(from) && to.k === "class") {
      if (!Ty.assignable(from, to, new Set(this.classes.keys()))) fail(`incompatible types: ${Ty.typeStr(from)} cannot be converted to ${Ty.typeStr(to)}`, e);
      return { code: r.code, type: to, text: t };
    }
    if (to.k === "class") {
      const user = this.classes.get(to.n);
      if (user) return { code: `$$rt.cast(${r.code}, ${user.js}, ${q(to.n)})`, type: to, text: t };
    }
    return { code: r.code, type: to, text: t };
  }

  // ---- calls
  private args(es: readonly A.Expr[], ctx: Ctx, expected: readonly (JType | undefined)[] = []): R[] {
    return es.map((a, i) => this.value(a, ctx, expected[i]));
  }

  private call(e: A.Call, ctx: Ctx): R {
    const t = text(e);
    if (e.isSuper) {
      if (["toString", "hashCode", "equals"].includes(e.name)) {
        const args = this.args(e.args, ctx);
        return { code: `$$rt.J.JObject.prototype.${e.name}.call(this${args.map((a) => ", " + a.code).join("")})`, type: e.name === "toString" ? T.string : e.name === "hashCode" ? T.int : T.boolean, text: t };
      }
      fail("super method calls", e, undefined, "unsupported");
    }
    if (!e.target) return this.userCall(ctx.cls, null, e, ctx, true);
    const target = this.expr(e.target, ctx);
    if (target.ref?.kind === "user") return this.userCall(target.ref.info!, null, e, ctx, false, true);
    if (target.ref?.kind === "lib") return this.staticLibCall(target.ref.name, e, ctx);
    if (target.ref?.kind === "pkg") return fail(`cannot find symbol\n  symbol:   class ${e.name}\n  location: package ${target.ref.name}`, e);
    const tt = target.type;
    if (tt.k === "prim") fail(`${tt.n} cannot be dereferenced`, e, Ty.isPrim(tt, "char") ? `To work with a char, use Character methods, e.g. Character.isDigit(${target.text}).` : undefined);
    if (tt.k === "void") fail("void cannot be dereferenced", e);
    if (tt.k === "null") fail("<null> cannot be dereferenced", e);
    if (tt.k === "class" && tt.n === "PrintStream") return this.printCall(target, e, ctx);
    if (tt.k === "class") {
      const user = this.classes.get(tt.n);
      if (user) return this.userCall(user, target, e, ctx, false);
      return this.libCall(target, tt, e, ctx);
    }
    if (tt.k === "array") {
      if (e.name === "length") fail("cannot find symbol\n  symbol:   method length()", e, "Arrays use the length field without parentheses: arr.length.");
      if (e.name === "clone") return { code: `$$rt.clone($$rt.nn(${target.code}, "invoke:Object.clone()", ${q(target.text)}))`, type: tt, text: t };
      if (["equals", "hashCode", "toString", "getClass"].includes(e.name)) {
        const args = this.args(e.args, ctx);
        return { code: `$$rt.call(${target.code}, ${q(e.name)}, [${args.map((a) => a.code).join(", ")}], ${q(target.text)})`, type: e.name === "equals" ? T.boolean : e.name === "hashCode" ? T.int : T.any, text: t };
      }
      fail(`cannot find symbol\n  symbol:   method ${e.name}()\n  location: ${Ty.typeStr(tt)}`, e, e.name === "size" ? "Arrays use the length field: arr.length." : "Arrays have no methods; use the Arrays class, e.g. Arrays.sort(arr).");
    }
    // unknown type: dynamic dispatch
    const args = this.args(e.args, ctx);
    return { code: `$$rt.call(${target.code}, ${q(e.name)}, [${args.map((a) => a.code).join(", ")}], ${q(target.text)})`, type: T.any, text: t };
  }

  private userCall(cls: ClassInfo, target: R | null, e: A.Call, ctx: Ctx, unqualified: boolean, staticRef = false): R {
    const t = text(e);
    // Unqualified calls also see the outer classes' static methods.
    let owner: ClassInfo | null = cls;
    let list: MethodInfo[] | undefined;
    for (; owner; owner = unqualified ? owner.outer : null) {
      list = owner.methods.get(e.name);
      if (list) break;
      if (!unqualified) break;
    }
    if (!list || !owner) {
      const argTypes = this.args(e.args, ctx).map((a) => Ty.typeStr(a.type));
      return fail(`cannot find symbol\n  symbol:   method ${e.name}(${argTypes.join(",")})${!unqualified ? `\n  location: class ${cls.name}` : ""}`, e, this.methodHint(e.name, cls));
    }
    const m = list.find((x) => x.params.length === e.args.length);
    if (!m) {
      const argTypes = this.args(e.args, ctx).map((a) => Ty.typeStr(a.type));
      const req = list[0]!.params.map((p) => Ty.typeStr(p.type)).join(",") || "no arguments";
      return fail(`method ${e.name} in class ${owner.name} cannot be applied to given types;\n  required: ${req}\n  found:    ${argTypes.join(",") || "no arguments"}`, e, `${e.name} takes ${list[0]!.params.length} argument${list[0]!.params.length === 1 ? "" : "s"}.`);
    }
    const args = e.args.map((a, i) => this.conv(this.value(a, ctx, m.params[i]!.type), m.params[i]!.type, a, "argument"));
    let code: string;
    if (m.isStatic) code = `${owner.js}.${m.js}(${args.join(", ")})`;
    else if (staticRef) return fail(`non-static method ${e.name}(${m.params.map((p) => Ty.typeStr(p.type)).join(",")}) cannot be referenced from a static context`, e, `Call it on an object, e.g. new ${cls.name}().${e.name}(...), or make the method static.`);
    else if (target) code = target.code === "this" ? `this.${m.js}(${args.join(", ")})` : `$$rt.nn(${target.code}, ${q(`invoke:${cls.name}.${e.name}()`)}, ${q(target.text)}).${m.js}(${args.join(", ")})`;
    else {
      if (ctx.isStatic || owner !== ctx.cls)
        return fail(`non-static method ${e.name}(${m.params.map((p) => Ty.typeStr(p.type)).join(",")}) cannot be referenced from a static context`, e, `Make ${e.name} static (static ${Ty.typeStr(m.ret)} ${e.name}(...)), or call it on an object.`);
      code = `this.${m.js}(${args.join(", ")})`;
    }
    let ret = m.ret;
    if (target && target.type.k === "class") ret = this.substitute(ret, cls, target.type);
    return { code, type: ret, text: t };
  }

  private methodHint(name: string, cls: ClassInfo): string | undefined {
    const all = [...cls.methods.keys()];
    const close = all.find((n) => n.toLowerCase() === name.toLowerCase());
    if (close) return `Did you mean ${close}? Java is case-sensitive.`;
    if (name === "print" || name === "println" || name === "printf") return `Printing is System.out.${name}(...).`;
    if (name === "len" || name === "length") return "Arrays use arr.length, Strings use s.length(), collections use size().";
    return undefined;
  }

  private printCall(target: R, e: A.Call, ctx: Ctx): R {
    const t = text(e);
    const args = this.args(e.args, ctx);
    switch (e.name) {
      case "println":
      case "print": {
        if (args.length > 1) fail(`no suitable method found for ${e.name}(${args.map((a) => Ty.typeStr(a.type)).join(",")})`, e, "println takes one value; join parts with +.");
        const a = args[0];
        const s = !a ? `""` : a.type.k === "array" && Ty.isPrim(a.type.of, "char") ? `$$rt.L.String.valueOf(${a.code})` : `$$rt.str(${a.code}, ${q(Ty.typeStr(a.type))})`;
        return { code: `${target.code}.${e.name}(${s})`, type: T.void, text: t };
      }
      case "printf":
      case "format":
        if (!args.length) fail("no suitable method found for printf(no arguments)", e);
        return { code: `${target.code}.printf(${args[0]!.code}, [${args.slice(1).map((a) => (Ty.isPrim(a.type, "char") ? a.code : this.num(a))).join(", ")}])`, type: T.void, text: t };
      case "flush":
        return { code: "undefined", type: T.void, text: t };
    }
    return fail(`cannot find symbol\n  symbol:   method ${e.name}\n  location: variable out of type PrintStream`, e, "Use System.out.println, print or printf.");
  }

  private staticLibCall(lib: string, e: A.Call, ctx: Ctx): R {
    const t = text(e);
    const sig = STATIC[lib]?.[e.name];
    if (!sig) {
      if (Ty.LIB_CLASSES[lib] && !STATIC[lib]) fail(`non-static method ${e.name}() cannot be referenced from a static context`, e, `${lib} is a type; call ${e.name} on an object of that type.`);
      return fail(`cannot find symbol\n  symbol:   method ${e.name}\n  location: class ${lib}`, e, lib === "Math" && e.name === "maximum" ? "Use Math.max(a, b)." : undefined);
    }
    const [ps, ret] = sig.split(":") as [string, string];
    const params = ps === "" ? [] : ps.split(",");
    const varargs = ps === "...";
    if (!varargs) {
      const min = params.filter((p) => p !== "*").length;
      if (e.args.length > params.length || e.args.length < Math.min(min, params.length)) {
        const argTypes = this.args(e.args, ctx).map((a) => Ty.typeStr(a.type));
        fail(`no suitable method found for ${e.name}(${argTypes.join(",")})`, e);
      }
    }
    // Lambdas passed to sort/max/min use the element type of the first argument.
    const first = e.args[0] ? this.value(e.args[0], ctx) : null;
    const elemOf = (r: R | null): JType => (!r ? T.any : r.type.k === "array" ? r.type.of : r.type.k === "class" ? (r.type.args[0] ?? T.any) : T.any);
    const args: R[] = e.args.map((a, i) => (i === 0 && first ? first : this.value(a, ctx, a.kind === "lambda" ? Ty.cls("Comparator", [elemOf(first)]) : undefined)));
    const codes = args.map((a, i) => {
      const p = varargs ? "*" : params[i] ?? "*";
      if (p === "n") {
        if (!Ty.isNumeric(a.type) && a.type.k !== "any") fail(`incompatible types: ${Ty.typeStr(a.type)} cannot be converted to int`, e.args[i]!, Ty.isString(a.type) && lib === "Integer" ? "Use Integer.parseInt(s) for Strings." : undefined);
        return this.num(a);
      }
      if (p === "s") {
        if (!Ty.isString(a.type) && a.type.k !== "any" && a.type.k !== "null") fail(`incompatible types: ${Ty.typeStr(a.type)} cannot be converted to String`, e.args[i]!, Ty.isPrim(a.type, "char") ? `To turn a digit char into its value use ${a.text} - '0' or Character.getNumericValue(${a.text}).` : undefined);
        return a.code;
      }
      if (p === "c") {
        if (Ty.isPrim(a.type, "int")) return `$$rt.chr(${a.code})`;
        if (!Ty.isPrim(Ty.unboxed(a.type), "char") && a.type.k !== "any") fail(`incompatible types: ${Ty.typeStr(a.type)} cannot be converted to char`, e.args[i]!);
        return a.code;
      }
      return a.code;
    });
    // Type-aware variants.
    if (lib === "String" && e.name === "valueOf" && args.length === 1) codes.push(q(Ty.typeStr(args[0]!.type)));
    if (lib === "Integer" && (e.name === "valueOf" || e.name === "toString") && args[0] && Ty.isPrim(args[0].type, "char") && e.name === "valueOf") codes[0] = this.num(args[0]);
    let type: JType;
    switch (ret) {
      case "N":
        type = args.length === 2 ? Ty.promote(args[0]!.type, args[1]!.type) : Ty.promoteUnary(args[0]?.type ?? T.int);
        if (args.some((a) => a.type.k === "any")) type = T.any;
        break;
      case "A1":
        type = args[0]?.type ?? T.any;
        break;
      case "E1":
        type = elemOf(args[0] ?? null);
        break;
      case "L":
        type = Ty.cls("List", [args.length === 1 && args[0]!.type.k === "array" && !Ty.isPrim(args[0]!.type.of) ? args[0]!.type.of : args[0] ? Ty.boxed(args[0].type) : T.any]);
        break;
      case "S":
        type = Ty.cls("Set", [args[0] ? Ty.boxed(args[0].type) : T.any]);
        break;
      default:
        type = Ty.sigType(ret, () => T.any);
    }
    let code = `$$rt.L.${lib}.${e.name}(${codes.join(", ")})`;
    if (lib === "Math" && Ty.isPrim(type, "int")) code = `(${code} | 0)`;
    if (lib === "Character" && (e.name === "toUpperCase" || e.name === "toLowerCase") && args[0] && Ty.isPrim(args[0].type, "int")) type = T.int;
    return { code, type, text: t };
  }

  private libCall(target: R, tt: JType & { k: "class" }, e: A.Call, ctx: Ctx): R {
    const t = text(e);
    const cands = Ty.libMethods(tt.n, e.name);
    if (!cands.length) {
      const known = Ty.LIB_CLASSES[tt.n === "Entry" ? "Map.Entry" : tt.n];
      if (known || Ty.isExceptionClass(tt.n)) {
        const hint =
          e.name === "length" && Ty.lineage(tt.n).includes("Collection")
            ? "Collections use size()."
            : e.name === "size" && Ty.isString(tt)
              ? "Strings use length()."
              : e.name === "add" && Ty.lineage(tt.n).includes("Map")
                ? "Maps use put(key, value)."
                : e.name === "push" && Ty.lineage(tt.n).includes("List")
                  ? "Lists use add(value)."
                  : e.name === "get" && Ty.isString(tt)
                    ? "Strings use charAt(i)."
                    : e.name === "append" && Ty.isString(tt)
                      ? "Strings are immutable: use + or a StringBuilder."
                      : undefined;
        fail(`cannot find symbol\n  symbol:   method ${e.name}(${this.args(e.args, ctx).map((a) => Ty.typeStr(a.type)).join(",")})\n  location: variable ${target.text} of type ${Ty.typeStr(tt)}`, e, hint);
      }
      const args = this.args(e.args, ctx);
      return { code: `$$rt.call(${target.code}, ${q(e.name)}, [${args.map((a) => a.code).join(", ")}], ${q(target.text)})`, type: T.any, text: t };
    }
    const bindFor = (owner: string) => Ty.binder(tt, owner);
    // Lambda arguments get parameter types from the element types.
    const elem = tt.args[0] ?? T.any;
    const lambdaExpect = (i: number): JType | undefined => {
      const a = e.args[i];
      if (!a || a.kind !== "lambda") return undefined;
      if (e.name === "sort") return Ty.cls("Comparator", [elem]);
      if (e.name === "forEach" && Ty.lineage(tt.n).includes("Map")) return Ty.cls("$Fn", [tt.args[0] ?? T.any, tt.args[1] ?? T.any]);
      if (e.name === "merge") return Ty.cls("$Fn", [tt.args[1] ?? T.any, tt.args[1] ?? T.any]);
      if (e.name === "computeIfAbsent") return Ty.cls("$Fn", [tt.args[0] ?? T.any]);
      if (e.name === "computeIfPresent" || e.name === "compute") return Ty.cls("$Fn", [tt.args[0] ?? T.any, tt.args[1] ?? T.any]);
      return Ty.cls("$Fn", [elem]);
    };
    const args = e.args.map((a, i) => this.value(a, ctx, lambdaExpect(i)));
    let sig = cands.filter((s) => s.params.length === args.length || s.params[0] === "...");
    if (!sig.length) {
      const req = cands.map((s) => `${s.name}(${s.params.join(",")})`).join(" or ");
      fail(`method ${e.name} in ${Ty.typeStr(tt)} cannot be applied to given types;\n  required: ${req}\n  found:    ${args.map((a) => Ty.typeStr(a.type)).join(",") || "no arguments"}`, e);
    }
    if (sig.length > 1 && args[0]) {
      const intArg = Ty.isPrim(args[0].type) && Ty.isIntegral(args[0].type);
      const pick = sig.find((s) => (s.params[0] === "int") === intArg);
      if (pick) sig = [pick];
    }
    const s = sig[0]!;
    const bind = bindFor(s.owner);
    const codes = args.map((a, i) => {
      const p = s.params[0] === "..." ? "*" : s.params[i]!;
      if (p === "*") return a.code;
      const pt = Ty.sigType(p, bind);
      return this.conv(a, pt, e.args[i]!, "argument");
    });
    const isList = Ty.lineage(tt.n).includes("List") || tt.n === "Vector" || tt.n === "Stack";
    const jsName = e.name === "remove" && s.params[0] === "int" && isList ? "removeAt" : e.name;
    if (tt.n === "StringBuilder" && e.name === "append" && args[0]) codes.push(q(Ty.typeStr(args[0].type)));
    if (Ty.isString(tt)) {
      if (e.name === "equals" && args[0] && !Ty.isString(args[0].type) && args[0].type.k !== "any" && args[0].type.k !== "null")
        this.warnings.push({ line: e.line, message: `${t} compares a String with a ${Ty.typeStr(args[0].type)}: it is always false.` });
    }
    const ret = Ty.sigType(s.ret, bind);
    return { code: `$$rt.call(${target.code}, ${q(jsName)}, [${codes.join(", ")}], ${q(target.text)}, ${q(`${tt.n}.${e.name}()`)})`, type: ret, text: t };
  }

  private newObj(e: A.New, ctx: Ctx, expected?: JType): R {
    const t = text(e);
    const user = this.classes.get(e.type.name);
    if (user) {
      if (!user.isStatic && ctx.isStatic && user.outer)
        fail(`non-static variable this cannot be referenced from a static context`, e, `${user.name} is an inner class. Declare it "static class ${user.name}" (or move it outside ${user.outer.name}) to create it from a static method.`);
      const ctors = user.ctors.length ? user.ctors : [{ arity: 0, params: [] as { name: string; type: JType }[] }];
      const c = ctors.find((x) => x.arity === e.args.length);
      if (!c) {
        const found = this.args(e.args, ctx).map((a) => Ty.typeStr(a.type)).join(",") || "no arguments";
        const req = ctors.map((x) => x.params.map((p) => Ty.typeStr(p.type)).join(",") || "no arguments").join(" or ");
        fail(`constructor ${user.name} in class ${user.name} cannot be applied to given types;\n  required: ${req}\n  found:    ${found}`, e);
      }
      const args = e.args.map((a, i) => this.conv(this.value(a, ctx, c!.params[i]!.type), c!.params[i]!.type, a, "argument"));
      const type = this.resolveType(e.type, ctx.tvars);
      return { code: `new ${user.js}(${args.join(", ")})`, type: type.k === "class" && !type.args.length && expected?.k === "class" && expected.n === user.name ? expected : type, text: t };
    }
    const name = e.type.name;
    if (Ty.isExceptionClass(name)) {
      this.resolveType(e.type, ctx.tvars);
      const args = this.args(e.args, ctx);
      return { code: `$$rt.exc(${q(name)}, [${args.map((a) => a.code).join(", ")}])`, type: Ty.cls(name), text: t };
    }
    if (ABSTRACT.has(name)) {
      this.resolveType(e.type, ctx.tvars);
      fail(`${name} is abstract; cannot be instantiated`, e, name === "List" ? "Create a concrete class: new ArrayList<>()." : name === "Map" ? "Create a concrete class: new HashMap<>()." : name === "Set" ? "Create a concrete class: new HashSet<>()." : name === "Queue" || name === "Deque" ? "Create a concrete class: new ArrayDeque<>() or new LinkedList<>()." : undefined);
    }
    let type = this.resolveType(e.type, ctx.tvars) as JType & { k: "class" };
    // Diamond: take the type arguments from the variable's declared type.
    if (!type.args.length && expected?.k === "class" && expected.args.length) type = { ...type, args: expected.args };
    const elem = type.args[0] ?? T.any;
    const args = e.args.map((a) => this.value(a, ctx, a.kind === "lambda" ? Ty.cls("Comparator", [name === "TreeMap" ? elem : elem]) : undefined));
    const ctorName = name === "StringBuffer" ? "StringBuffer" : name;
    if (!["ArrayList", "LinkedList", "Vector", "Stack", "ArrayDeque", "PriorityQueue", "HashMap", "LinkedHashMap", "TreeMap", "HashSet", "LinkedHashSet", "TreeSet", "StringBuilder", "StringBuffer", "Random", "Object", "String", "Integer", "Scanner"].includes(name))
      fail(`${name} can't be created with new here`, e, undefined, "unsupported");
    if (name === "String" && args.length === 1 && args[0]!.type.k === "array") return { code: `$$rt.NEW.String(${args[0]!.code})`, type: T.string, text: t };
    return { code: `$$rt.NEW[${q(ctorName)}](${args.map((a) => a.code).join(", ")})`, type: name === "String" ? T.string : type, text: t };
  }

  private lambda(e: A.Lambda, ctx: Ctx, expected?: JType): R {
    const paramTypes: JType[] = expected?.k === "class" ? (expected.n === "Comparator" ? [expected.args[0] ?? T.any, expected.args[0] ?? T.any] : expected.n === "$Fn" ? [...expected.args] : []) : [];
    const inner: Ctx = { ...ctx, scopes: [...ctx.scopes, new Map()], traced: false, ret: null, where: "lambda expression" };
    const params = e.params.map((p, i) => {
      const type = p.type ? this.resolveType(p.type, ctx.tvars) : paramTypes[i] ?? T.any;
      return this.declareLocal(inner, p.name, type, false, e);
    });
    const body = e.body.kind === "block" ? `{ ${this.block(e.body.body, inner)} }` : `(${this.lambdaBody(e.body, inner)})`;
    return { code: `((${params.join(", ")}) => ${body})`, type: Ty.cls("$Lambda"), text: text(e) };
  }

  private lambdaBody(e: A.Expr, ctx: Ctx): string {
    const r = this.expr(e, ctx);
    return r.code;
  }

  private methodRef(e: A.MethodRef, ctx: Ctx): R {
    const t = `${"name" in e.target ? (e.target as A.Name).name : "?"}::${e.name}`;
    const target = e.target as A.Expr;
    if (target.kind === "name") {
      const user = this.classes.get(target.name);
      if (user) {
        const m = user.methods.get(e.name)?.[0];
        if (!m) fail(`invalid method reference\n  cannot find symbol: method ${e.name}`, e);
        return { code: m!.isStatic ? `((...a) => ${user.js}.${m!.js}(...a))` : `((o, ...a) => o.${m!.js}(...a))`, type: Ty.cls("$Lambda"), text: t };
      }
      if (LANG_STATIC.has(target.name) && STATIC[target.name]?.[e.name]) return { code: `((...a) => $$rt.L.${target.name}.${e.name}(...a))`, type: Ty.cls("$Lambda"), text: t };
      if (Ty.LIB_CLASSES[target.name]) return { code: `((o, ...a) => $$rt.call(o, ${q(e.name)}, a, "receiver"))`, type: Ty.cls("$Lambda"), text: t };
    }
    const r = this.value(target, ctx);
    return { code: `((...a) => $$rt.call(${r.code}, ${q(e.name)}, a, ${q(r.text)}))`, type: Ty.cls("$Lambda"), text: t };
  }
}
