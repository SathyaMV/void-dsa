/** Recursive-descent parser for the Java subset. Errors read like javac's. */
import type * as A from "./ast";
import { JavaCompileError, type Token, tokenize } from "./lexer";

const PRIMITIVES = new Set(["int", "long", "double", "float", "char", "boolean", "byte", "short"]);
const MODIFIERS = new Set(["public", "private", "protected", "static", "final", "abstract", "synchronized", "native", "transient", "volatile", "strictfp", "default"]);

const BINARY_PREC: Record<string, number> = {
  "||": 1, "&&": 2, "|": 3, "^": 4, "&": 5, "==": 6, "!=": 6, "<": 7, ">": 7, "<=": 7, ">=": 7, instanceof: 7,
  "<<": 8, ">>": 8, ">>>": 8, "+": 9, "-": 9, "*": 10, "/": 10, "%": 10,
};
const ASSIGN_OPS = new Set(["=", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<=", ">>=", ">>>="]);

export function parseJava(src: string): A.CompilationUnit {
  return new Parser(tokenize(src)).unit();
}

class Parser {
  private p = 0;
  constructor(private toks: Token[]) {}

  // ------------------------------------------------------------ helpers
  private get t(): Token {
    return this.toks[this.p]!;
  }
  private peek(k = 1): Token {
    return this.toks[Math.min(this.p + k, this.toks.length - 1)]!;
  }
  private is(text: string): boolean {
    const t = this.t;
    return (t.kind === "op" || t.kind === "kw") && t.text === text;
  }
  private accept(text: string): boolean {
    if (this.is(text)) {
      this.p++;
      return true;
    }
    return false;
  }
  private fail(msg: string, tok: Token = this.t, hint?: string): never {
    throw new JavaCompileError(msg, tok.line, tok.col, hint, "syntax");
  }
  private unsupported(what: string, tok: Token = this.t): never {
    throw new JavaCompileError(`${what} isn't supported by VoidDSA's Java runner yet.`, tok.line, tok.col, "Stick to classes, static methods, arrays, strings and java.util collections.", "unsupported");
  }
  private expect(text: string, what = `'${text}'`): Token {
    if (this.is(text)) return this.toks[this.p++]!;
    // javac reports a missing ';' at the end of the previous token.
    if (text === ";" || text === ")") {
      const prev = this.toks[this.p - 1];
      if (prev && prev.line < this.t.line) {
        throw new JavaCompileError(`${what} expected`, prev.line, prev.col + prev.text.length, text === ";" ? "Every statement in Java ends with a semicolon." : undefined, "syntax");
      }
    }
    return this.fail(`${what} expected${this.t.kind === "eof" ? "" : `, but found '${this.t.text}'`}`, this.t, text === "}" ? "Check that every '{' has a matching '}'." : undefined);
  }
  private ident(what = "<identifier>"): Token {
    if (this.t.kind === "id") return this.toks[this.p++]!;
    if (this.t.kind === "kw" && !["true", "false", "null", "this", "new"].includes(this.t.text) && !PRIMITIVES.has(this.t.text))
      return this.fail(`'${this.t.text}' is a reserved word and can't be used as a name`);
    return this.fail(`${what} expected${this.t.kind === "eof" ? "" : `, but found '${this.t.text}'`}`);
  }
  private pos(tok: Token = this.t) {
    return { line: tok.line, col: tok.col };
  }
  /** '>' that may be the first char of '>>' or '>>>' (closing nested generics). */
  private closeAngle() {
    const t = this.t;
    if (t.kind === "op" && t.text.startsWith(">")) {
      if (t.text === ">") this.p++;
      else this.toks[this.p] = { ...t, text: t.text.slice(1), col: t.col + 1, pos: t.pos + 1 };
      return;
    }
    this.fail(`'>' expected`);
  }
  private speculate<T>(fn: () => T): T | null {
    const save = this.p;
    const saveToks = this.toks;
    this.toks = [...this.toks];
    try {
      return fn();
    } catch (e) {
      if (!(e instanceof JavaCompileError)) throw e;
      this.p = save;
      this.toks = saveToks;
      return null;
    }
  }

  // ------------------------------------------------------------ declarations
  unit(): A.CompilationUnit {
    if (this.accept("package")) {
      this.qualified();
      this.expect(";");
    }
    const imports: string[] = [];
    while (this.is("import")) {
      this.p++;
      const isStatic = this.accept("static");
      const name = this.qualified(true);
      if (!isStatic) imports.push(name);
      this.expect(";");
    }
    const classes: A.ClassDecl[] = [];
    while (this.t.kind !== "eof") {
      if (this.accept(";")) continue;
      const mods = this.modifiers();
      classes.push(this.typeDecl(mods));
    }
    return { classes, imports };
  }

  private qualified(star = false): string {
    let name = this.ident().text;
    while (this.accept(".")) {
      if (star && this.accept("*")) return name + ".*";
      name += "." + this.ident().text;
    }
    return name;
  }

  private modifiers(): Set<string> {
    const mods = new Set<string>();
    for (;;) {
      if (this.is("@")) {
        this.p++;
        this.qualified();
        if (this.accept("(")) {
          let depth = 1;
          while (depth > 0 && this.t.kind !== "eof") {
            if (this.is("(")) depth++;
            if (this.is(")")) depth--;
            this.p++;
          }
        }
        continue;
      }
      if (this.t.kind === "kw" && MODIFIERS.has(this.t.text)) {
        mods.add(this.t.text);
        this.p++;
        continue;
      }
      return mods;
    }
  }

  private typeDecl(mods: Set<string>): A.ClassDecl {
    if (this.is("interface")) this.unsupported("Interfaces");
    if (this.is("enum")) this.unsupported("Enums");
    if (this.is("record")) this.unsupported("Records");
    const kw = this.expect("class", "class, interface or enum");
    const name = this.ident("class name").text;
    const typeParams = this.typeParamsDecl();
    if (this.is("extends")) this.unsupported("Inheritance (extends)");
    if (this.accept("implements")) {
      do this.type();
      while (this.accept(","));
    }
    this.expect("{");
    const fields: A.FieldDecl[] = [];
    const methods: A.MethodDecl[] = [];
    const ctors: A.CtorDecl[] = [];
    const nested: A.ClassDecl[] = [];
    while (!this.is("}")) {
      if (this.t.kind === "eof") this.expect("}", "'}'");
      if (this.accept(";")) continue;
      const start = this.t;
      const m = this.modifiers();
      if (this.is("{")) this.unsupported(m.has("static") ? "Static initializer blocks" : "Instance initializer blocks");
      if (this.is("class") || this.is("interface") || this.is("enum") || this.is("record")) {
        nested.push(this.typeDecl(m));
        continue;
      }
      const tps = this.typeParamsDecl();
      // Constructor: Name(
      if (this.t.kind === "id" && this.t.text === name && this.peek().text === "(") {
        const nameTok = this.ident();
        const params = this.params();
        this.throwsClause();
        const body = this.block();
        ctors.push({ ...this.pos(nameTok), params, body });
        continue;
      }
      if (this.t.kind === "id" && this.peek().text === "(" ) {
        this.fail(`invalid method declaration; return type required`, this.t, `Add a return type before ${this.t.text}, e.g. "static void ${this.t.text}(...)", or use the class name ${name} for a constructor.`);
      }
      const type = this.is("void") ? (this.p++, { name: "void", args: [], dims: 0, line: this.toks[this.p - 1]!.line }) : this.type();
      const nameTok = this.ident("name");
      if (this.is("(")) {
        const params = this.params();
        let ret = type;
        let extra = 0;
        while (this.is("[") && this.peek().text === "]") {
          this.p += 2;
          extra++;
        }
        if (extra) ret = { ...ret, dims: ret.dims + extra };
        this.throwsClause();
        let body: A.Block | null = null;
        if (!this.accept(";")) body = this.block();
        else if (!m.has("abstract") && !m.has("native")) this.fail("missing method body, or declare abstract", nameTok);
        if (m.has("abstract")) this.unsupported("Abstract methods", start);
        methods.push({ ...this.pos(nameTok), name: nameTok.text, isStatic: m.has("static"), typeParams: tps, ret, params, body, endLine: this.toks[this.p - 1]!.line });
        continue;
      }
      // Field(s)
      let declTok = nameTok;
      for (;;) {
        let dims = 0;
        while (this.accept("[")) {
          this.expect("]");
          dims++;
        }
        const ft = dims ? { ...type, dims: type.dims + dims } : type;
        let init: A.Expr | A.ArrayInit | null = null;
        if (this.accept("=")) init = this.is("{") ? this.arrayInit() : this.expr();
        fields.push({ ...this.pos(declTok), isStatic: m.has("static"), type: ft, name: declTok.text, init });
        if (!this.accept(",")) break;
        declTok = this.ident();
      }
      this.expect(";");
    }
    const end = this.expect("}");
    return { kind: "class", ...this.pos(kw), name, isStatic: mods.has("static"), typeParams, fields, methods, ctors, nested, endLine: end.line };
  }

  private typeParamsDecl(): string[] {
    const out: string[] = [];
    if (!this.is("<")) return out;
    this.p++;
    do {
      out.push(this.ident().text);
      if (this.accept("extends")) {
        do this.type();
        while (this.accept("&"));
      }
    } while (this.accept(","));
    this.closeAngle();
    return out;
  }

  private throwsClause() {
    if (this.accept("throws")) {
      do this.qualified();
      while (this.accept(","));
    }
  }

  private params(): A.Param[] {
    this.expect("(");
    const out: A.Param[] = [];
    if (!this.is(")")) {
      do {
        this.modifiers();
        const type = this.type();
        const varargs = this.accept("...");
        const nameTok = this.ident("parameter name");
        let dims = 0;
        while (this.accept("[")) {
          this.expect("]");
          dims++;
        }
        out.push({ type: varargs || dims ? { ...type, dims: type.dims + dims + (varargs ? 1 : 0) } : type, name: nameTok.text, varargs, line: nameTok.line });
      } while (this.accept(","));
    }
    this.expect(")");
    return out;
  }

  /** A type: int, String, List<Integer>, int[][], Map.Entry<K, V>, ? extends T */
  type(): A.TypeNode {
    const start = this.t;
    if (this.accept("?")) {
      if (this.accept("extends") || this.accept("super")) return this.type();
      return { name: "Object", args: [], dims: 0, line: start.line };
    }
    let name: string;
    if (this.t.kind === "kw" && PRIMITIVES.has(this.t.text)) {
      name = this.t.text;
      this.p++;
    } else {
      name = this.ident("type").text;
      let args: A.TypeNode[] = [];
      for (;;) {
        if (this.is("<")) args = this.typeArgs();
        if (this.is(".") && this.peek().kind === "id") {
          this.p++;
          name += "." + this.ident().text;
          continue;
        }
        break;
      }
      let dims = 0;
      while (this.is("[") && this.peek().text === "]") {
        this.p += 2;
        dims++;
      }
      // java.util.List -> List
      const short = name.startsWith("java.") ? name.split(".").pop()! : name;
      return { name: short, args, dims, line: start.line };
    }
    let dims = 0;
    while (this.is("[") && this.peek().text === "]") {
      this.p += 2;
      dims++;
    }
    return { name, args: [], dims, line: start.line };
  }

  private typeArgs(): A.TypeNode[] {
    this.expect("<");
    const out: A.TypeNode[] = [];
    if (this.t.kind === "op" && this.t.text.startsWith(">")) {
      this.closeAngle(); // diamond <>
      return out;
    }
    do out.push(this.type());
    while (this.accept(","));
    this.closeAngle();
    return out;
  }

  // ------------------------------------------------------------ statements
  block(): A.Block {
    const open = this.expect("{");
    const body: A.Stmt[] = [];
    while (!this.is("}")) {
      if (this.t.kind === "eof") this.fail("reached end of file while parsing", this.t, "A '}' is missing.");
      body.push(this.statement());
    }
    const close = this.expect("}");
    return { kind: "block", ...this.pos(open), body, endLine: close.line };
  }

  private isLocalVarStart(): boolean {
    const t = this.t;
    if (t.kind === "kw" && (PRIMITIVES.has(t.text) || t.text === "final")) return true;
    if (t.kind === "kw" && t.text === "var" && this.peek().kind === "id") return true;
    if (t.kind !== "id") return false;
    const save = this.p;
    const toks = this.toks;
    const ok = this.speculate(() => {
      this.type();
      return this.t.kind === "id" && ["=", ";", ",", "[", ":"].includes(this.peek().text);
    });
    this.p = save;
    this.toks = toks;
    return ok === true;
  }

  private localVar(): A.LocalVar {
    const start = this.t;
    const mods = this.modifiers();
    let type: A.TypeNode | "var";
    if (this.is("var")) {
      this.p++;
      type = "var";
    } else type = this.type();
    const decls: A.Declarator[] = [];
    do {
      const n = this.ident("variable name");
      let dims = 0;
      while (this.accept("[")) {
        this.expect("]");
        dims++;
      }
      let init: A.Expr | A.ArrayInit | null = null;
      if (this.accept("=")) init = this.is("{") ? this.arrayInit() : this.expr();
      decls.push({ name: n.text, dims, init, line: n.line, col: n.col });
    } while (this.accept(","));
    return { kind: "local", ...this.pos(start), isFinal: mods.has("final"), type, decls };
  }

  statement(): A.Stmt {
    const t = this.t;
    const at = this.pos(t);
    if (this.is("{")) return this.block();
    if (this.accept(";")) return { kind: "empty", ...at };
    if (t.kind === "id" && this.peek().text === ":" ) {
      this.p += 2;
      return { kind: "labeled", ...at, label: t.text, body: this.statement() };
    }
    if (t.kind === "kw") {
      switch (t.text) {
        case "if": {
          this.p++;
          this.expect("(");
          const cond = this.expr();
          this.expect(")");
          const then = this.statement();
          const els = this.accept("else") ? this.statement() : null;
          return { kind: "if", ...at, cond, then, else: els };
        }
        case "while": {
          this.p++;
          this.expect("(");
          const cond = this.expr();
          this.expect(")");
          return { kind: "while", ...at, cond, body: this.statement() };
        }
        case "do": {
          this.p++;
          const body = this.statement();
          const w = this.expect("while");
          this.expect("(");
          const cond = this.expr();
          this.expect(")");
          this.expect(";");
          return { kind: "do", ...at, cond, body, condLine: w.line };
        }
        case "for":
          return this.forStmt();
        case "return": {
          this.p++;
          const value = this.is(";") ? null : this.expr();
          this.expect(";");
          return { kind: "return", ...at, value };
        }
        case "break":
        case "continue": {
          this.p++;
          const label = this.t.kind === "id" ? this.ident().text : null;
          this.expect(";");
          return { kind: t.text, ...at, label } as A.Break | A.Continue;
        }
        case "throw": {
          this.p++;
          const value = this.expr();
          this.expect(";");
          return { kind: "throw", ...at, value };
        }
        case "try":
          return this.tryStmt();
        case "switch":
          return this.switchStmt();
        case "class":
        case "interface":
        case "enum":
          this.unsupported("Local classes");
          break;
        case "this":
        case "super":
          if (this.peek().text === "(") {
            this.p++;
            const args = this.args();
            this.expect(";");
            return { kind: "ctorcall", ...at, target: t.text as "this" | "super", args };
          }
          break;
        case "else":
          this.fail("'else' without 'if'", t, "Check the braces before this else.");
          break;
        case "case":
        case "default":
          this.fail(`orphaned ${t.text}`);
          break;
        case "assert":
          this.unsupported("assert");
          break;
        case "synchronized":
          this.unsupported("synchronized");
          break;
      }
    }
    if (this.isLocalVarStart()) {
      const lv = this.localVar();
      this.expect(";");
      return lv;
    }
    const expr = this.expr();
    if (!["assign", "incdec", "call", "new"].includes(expr.kind)) {
      if (this.is(";")) this.fail("not a statement", { ...t }, expr.kind === "binary" && (expr as A.Binary).op === "==" ? "Did you mean '=' (assignment)?" : undefined);
    }
    this.expect(";");
    return { kind: "expr", ...at, expr };
  }

  private forStmt(): A.For | A.ForEach {
    const at = this.pos();
    this.expect("for");
    this.expect("(");
    // for-each?
    const fe = this.speculate(() => {
      this.modifiers();
      let type: A.TypeNode | "var";
      if (this.is("var")) {
        this.p++;
        type = "var";
      } else type = this.type();
      const name = this.ident().text;
      this.expect(":");
      return { type, name };
    });
    if (fe) {
      const iterable = this.expr();
      this.expect(")");
      return { kind: "foreach", ...at, type: fe.type, name: fe.name, iterable, body: this.statement() };
    }
    let init: A.LocalVar | A.Expr[] | null = null;
    if (!this.is(";")) {
      if (this.isLocalVarStart()) init = this.localVar();
      else {
        const list: A.Expr[] = [];
        do list.push(this.expr());
        while (this.accept(","));
        init = list;
      }
    }
    this.expect(";");
    const cond = this.is(";") ? null : this.expr();
    this.expect(";");
    const update: A.Expr[] = [];
    if (!this.is(")")) {
      do update.push(this.expr());
      while (this.accept(","));
    }
    this.expect(")");
    return { kind: "for", ...at, init, cond, update, body: this.statement() };
  }

  private tryStmt(): A.Try {
    const at = this.pos();
    this.expect("try");
    if (this.is("(")) this.unsupported("try-with-resources");
    const body = this.block();
    const catches: A.Catch[] = [];
    while (this.is("catch")) {
      const c = this.t;
      this.p++;
      this.expect("(");
      this.modifiers();
      const types = [this.type()];
      while (this.accept("|")) types.push(this.type());
      const name = this.ident().text;
      this.expect(")");
      catches.push({ types, name, body: this.block(), line: c.line });
    }
    const fin = this.accept("finally") ? this.block() : null;
    if (!catches.length && !fin) this.fail("'try' without 'catch' or 'finally'");
    return { kind: "try", ...at, body, catches, fin };
  }

  private switchStmt(): A.Switch {
    const at = this.pos();
    this.expect("switch");
    this.expect("(");
    const subject = this.expr();
    this.expect(")");
    this.expect("{");
    const cases: A.SwitchCase[] = [];
    while (!this.accept("}")) {
      const c = this.t;
      let labels: A.Expr[] | null;
      if (this.accept("default")) labels = null;
      else {
        this.expect("case", "'case', 'default', or '}'");
        labels = [];
        do labels.push(this.ternary());
        while (this.accept(","));
      }
      if (this.accept("->")) {
        let body: A.Stmt;
        if (this.is("{")) body = this.block();
        else if (this.is("throw")) body = this.statement();
        else {
          const e = this.expr();
          this.expect(";");
          body = { kind: "expr", line: e.line, col: e.col, expr: e };
        }
        cases.push({ labels, body: [body], arrow: true, line: c.line });
      } else {
        this.expect(":", "':' or '->'");
        const body: A.Stmt[] = [];
        while (!this.is("case") && !this.is("default") && !this.is("}")) {
          if (this.t.kind === "eof") this.expect("}");
          body.push(this.statement());
        }
        cases.push({ labels, body, arrow: false, line: c.line });
      }
    }
    return { kind: "switch", ...at, subject, cases };
  }

  // ------------------------------------------------------------ expressions
  expr(): A.Expr {
    return this.assignment();
  }

  private args(): A.Expr[] {
    this.expect("(");
    const out: A.Expr[] = [];
    if (!this.is(")")) {
      do out.push(this.expr());
      while (this.accept(","));
    }
    this.expect(")", "')'");
    return out;
  }

  arrayInit(): A.ArrayInit {
    const open = this.expect("{");
    const items: (A.Expr | A.ArrayInit)[] = [];
    while (!this.is("}")) {
      items.push(this.is("{") ? this.arrayInit() : this.expr());
      if (!this.accept(",")) break;
    }
    this.expect("}");
    return { kind: "arrayinit", ...this.pos(open), items };
  }

  private isLambdaStart(): boolean {
    if (this.t.kind === "id" && this.peek().text === "->") return true;
    if (!this.is("(")) return false;
    let depth = 0;
    for (let k = this.p; k < this.toks.length; k++) {
      const tx = this.toks[k]!.text;
      if (tx === "(") depth++;
      else if (tx === ")") {
        depth--;
        if (depth === 0) return this.toks[k + 1]?.text === "->";
      } else if (tx === ";" || tx === "{" || tx === "}") return false;
    }
    return false;
  }

  private lambda(): A.Lambda {
    const at = this.pos();
    const params: { name: string; type: A.TypeNode | null }[] = [];
    if (this.t.kind === "id") params.push({ name: this.ident().text, type: null });
    else {
      this.expect("(");
      if (!this.is(")")) {
        do {
          if ((this.t.kind as string) === "id" && (this.peek().text === "," || this.peek().text === ")")) params.push({ name: this.ident().text, type: null });
          else {
            this.modifiers();
            const type = this.type();
            params.push({ name: this.ident().text, type });
          }
        } while (this.accept(","));
      }
      this.expect(")");
    }
    this.expect("->");
    const body = this.is("{") ? this.block() : this.expr();
    return { kind: "lambda", ...at, params, body };
  }

  private assignment(): A.Expr {
    if (this.isLambdaStart()) return this.lambda();
    const left = this.ternary();
    if (this.t.kind === "op" && ASSIGN_OPS.has(this.t.text)) {
      const op = this.t;
      this.p++;
      if (!["name", "field", "index"].includes(left.kind)) this.fail("unexpected type", op, "The left side of an assignment must be a variable, a field or an array element.");
      const value = this.is("{") ? this.fail("illegal start of expression", this.t, "Array initializers like {1, 2} only work in declarations; use new int[]{1, 2}.") : this.assignment();
      return { kind: "assign", line: op.line, col: op.col, op: op.text, target: left, value };
    }
    return left;
  }

  private ternary(): A.Expr {
    const test = this.binary(1);
    if (this.is("?")) {
      const q = this.t;
      this.p++;
      const then = this.isLambdaStart() ? this.lambda() : this.ternary();
      this.expect(":");
      const els = this.isLambdaStart() ? this.lambda() : this.ternary();
      return { kind: "cond", line: q.line, col: q.col, test, then, else: els };
    }
    return test;
  }

  private binary(minPrec: number): A.Expr {
    let left = this.unary();
    for (;;) {
      const t = this.t;
      const op = t.text;
      const prec = (t.kind === "op" || op === "instanceof") ? BINARY_PREC[op] : undefined;
      if (prec === undefined || prec < minPrec) return left;
      this.p++;
      if (op === "instanceof") {
        this.accept("final");
        const type = this.type();
        const bind = this.t.kind === "id" ? this.ident().text : null;
        left = { kind: "instanceof", line: t.line, col: t.col, expr: left, type, bind };
        continue;
      }
      const right = this.binary(prec + 1);
      left = { kind: "binary", line: t.line, col: t.col, op, left, right };
    }
  }

  private unary(): A.Expr {
    const t = this.t;
    if (t.kind === "op") {
      if (t.text === "++" || t.text === "--") {
        this.p++;
        const target = this.unary();
        if (!["name", "field", "index"].includes(target.kind)) this.fail("unexpected type", t, `${t.text} needs a variable.`);
        return { kind: "incdec", line: t.line, col: t.col, op: t.text, prefix: true, target };
      }
      if (t.text === "-" || t.text === "+" || t.text === "!" || t.text === "~") {
        this.p++;
        // -2147483648 is the only place that literal is allowed.
        if (t.text === "-" && this.t.kind === "int" && this.t.value === 2147483648) {
          const lit = this.t;
          this.p++;
          return this.postfix({ kind: "lit", line: lit.line, col: lit.col, type: "int", value: -2147483648, text: "-2147483648" });
        }
        return { kind: "unary", line: t.line, col: t.col, op: t.text as A.Unary["op"], expr: this.unary() };
      }
      if (t.text === "(") {
        const cast = this.speculate(() => {
          this.p++;
          const type = this.type();
          this.expect(")");
          const next = this.t;
          const primitive = PRIMITIVES.has(type.name) && type.dims === 0;
          const startsOperand =
            ["id", "int", "long", "double", "float", "char", "string"].includes(next.kind) ||
            (next.kind === "kw" && ["this", "new", "true", "false", "null", "super"].includes(next.text)) ||
            (next.kind === "op" && ["(", "!", "~"].includes(next.text)) ||
            (primitive && next.kind === "op" && ["-", "+", "++", "--"].includes(next.text));
          if (!startsOperand) throw new JavaCompileError("not a cast", 0, 0);
          return type;
        });
        if (cast) return { kind: "cast", line: t.line, col: t.col, type: cast, expr: this.isLambdaStart() ? this.lambda() : this.unary() };
      }
    }
    return this.postfix(this.primary());
  }

  private postfix(e: A.Expr): A.Expr {
    for (;;) {
      const t = this.t;
      if (this.is(".")) {
        this.p++;
        if (this.is("<")) this.typeArgs(); // obj.<T>method()
        const name = this.ident("member name");
        if (this.is("(")) e = { kind: "call", line: name.line, col: name.col, target: e, name: name.text, args: this.args() };
        else e = { kind: "field", line: name.line, col: name.col, target: e, name: name.text };
        continue;
      }
      if (this.is("[")) {
        this.p++;
        const index = this.expr();
        this.expect("]");
        e = { kind: "index", line: t.line, col: t.col, target: e, index };
        continue;
      }
      if (this.is("++") || this.is("--")) {
        if (!["name", "field", "index"].includes(e.kind)) this.fail("unexpected type", t);
        this.p++;
        e = { kind: "incdec", line: t.line, col: t.col, op: t.text as "++" | "--", prefix: false, target: e };
        continue;
      }
      if (this.is("::")) {
        this.p++;
        const name = this.is("new") ? (this.p++, "new") : this.ident().text;
        e = { kind: "methodref", line: t.line, col: t.col, target: e, name };
        continue;
      }
      return e;
    }
  }

  private primary(): A.Expr {
    const t = this.t;
    const at = this.pos(t);
    switch (t.kind) {
      case "int":
        if (t.value === 2147483648) this.fail("integer number too large: 2147483648");
        this.p++;
        return { kind: "lit", ...at, type: "int", value: t.value as number, text: t.text };
      case "long":
      case "double":
      case "float":
        this.p++;
        return { kind: "lit", ...at, type: t.kind, value: t.value as number, text: t.text };
      case "char":
        this.p++;
        return { kind: "lit", ...at, type: "char", value: t.value as string, text: t.text };
      case "string":
        this.p++;
        return { kind: "lit", ...at, type: "String", value: t.value as string, text: t.text };
      case "id": {
        this.p++;
        if (this.is("(")) return { kind: "call", ...at, target: null, name: t.text, args: this.args() };
        // Generic type used as a method-ref target: List<String>::size (rare) is not supported.
        return { kind: "name", ...at, name: t.text };
      }
      case "kw":
        switch (t.text) {
          case "true":
          case "false":
            this.p++;
            return { kind: "lit", ...at, type: "boolean", value: t.text === "true", text: t.text };
          case "null":
            this.p++;
            return { kind: "lit", ...at, type: "null", value: null, text: "null" };
          case "this":
            this.p++;
            return { kind: "this", ...at };
          case "super":
            this.p++;
            this.expect(".");
            {
              const name = this.ident();
              return { kind: "call", ...at, target: null, name: name.text, args: this.args(), isSuper: true };
            }
          case "new":
            return this.newExpr();
          case "switch":
            this.unsupported("Switch expressions");
        }
        if (PRIMITIVES.has(t.text)) {
          // int[]::new, int.class — not supported
          this.fail(`'.class' expected`, t);
        }
        break;
      case "op":
        if (t.text === "(") {
          this.p++;
          const e = this.expr();
          this.expect(")");
          return e;
        }
        if (t.text === "{") this.fail("illegal start of expression", t, "Array initializers like {1, 2} only work in declarations; use new int[]{1, 2}.");
        break;
    }
    return this.fail(t.kind === "eof" ? "reached end of file while parsing" : "illegal start of expression", t);
  }

  private newExpr(): A.Expr {
    const at = this.pos();
    this.expect("new");
    const base = this.t;
    let name: string;
    let args: A.TypeNode[] = [];
    if (this.t.kind === "kw" && PRIMITIVES.has(this.t.text)) {
      name = this.t.text;
      this.p++;
    } else {
      name = this.ident("class name").text;
      for (;;) {
        if (this.is("<")) args = this.typeArgs();
        if (this.is(".") && this.peek().kind === "id") {
          this.p++;
          name += "." + this.ident().text;
          continue;
        }
        break;
      }
      if (name.startsWith("java.")) name = name.split(".").pop()!;
    }
    const elem: A.TypeNode = { name, args, dims: 0, line: base.line };
    if (this.is("[")) {
      const sizes: A.Expr[] = [];
      let dims = 0;
      while (this.is("[")) {
        this.p++;
        if (this.is("]")) {
          this.p++;
          dims++;
          continue;
        }
        if (dims > sizes.length) this.fail("']' expected");
        sizes.push(this.expr());
        this.expect("]");
        dims++;
      }
      let init: A.ArrayInit | null = null;
      if (this.is("{")) {
        if (sizes.length) this.fail("array creation with both dimension expression and initialization is illegal");
        init = this.arrayInit();
      } else if (!sizes.length) this.fail("array dimension missing");
      return { kind: "newarray", ...at, elem, sizes, dims, init };
    }
    const callArgs = this.args();
    if (this.is("{")) this.unsupported("Anonymous classes");
    return { kind: "new", ...at, type: elem, args: callArgs };
  }
}
