/** Syntax tree for the Java subset. Every node knows its line for errors and steps. */

export interface TypeNode {
  readonly name: string; // "int", "String", "List", "Map.Entry", "?"
  readonly args: readonly TypeNode[];
  readonly dims: number;
  readonly line: number;
}

interface Base {
  readonly line: number;
  readonly col: number;
}

export interface CompilationUnit {
  readonly classes: readonly ClassDecl[];
  /** e.g. "java.util.*", "java.util.List" */
  readonly imports: readonly string[];
}

export interface ClassDecl extends Base {
  readonly kind: "class";
  readonly name: string;
  readonly isStatic: boolean;
  readonly typeParams: readonly string[];
  readonly fields: readonly FieldDecl[];
  readonly methods: readonly MethodDecl[];
  readonly ctors: readonly CtorDecl[];
  readonly nested: readonly ClassDecl[];
  readonly endLine: number;
}

export interface FieldDecl extends Base {
  readonly isStatic: boolean;
  readonly type: TypeNode;
  readonly name: string;
  readonly init: Expr | ArrayInit | null;
}

export interface Param {
  readonly isFinal?: boolean;
  readonly type: TypeNode;
  readonly name: string;
  readonly varargs: boolean;
  readonly line: number;
}

export interface MethodDecl extends Base {
  readonly name: string;
  readonly isStatic: boolean;
  readonly typeParams: readonly string[];
  readonly ret: TypeNode; // name "void" for void
  readonly params: readonly Param[];
  readonly body: Block | null;
  readonly endLine: number;
}

export interface CtorDecl extends Base {
  readonly params: readonly Param[];
  readonly body: Block;
}

// ---------------------------------------------------------------- statements

export type Stmt =
  | Block
  | LocalVar
  | ExprStmt
  | If
  | While
  | DoWhile
  | For
  | ForEach
  | Return
  | Break
  | Continue
  | Throw
  | Try
  | Switch
  | Labeled
  | Empty
  | CtorCall;

export interface Block extends Base {
  readonly kind: "block";
  readonly body: readonly Stmt[];
  readonly endLine: number;
}
export interface Declarator {
  readonly name: string;
  readonly dims: number;
  readonly init: Expr | ArrayInit | null;
  readonly line: number;
  readonly col: number;
}
export interface LocalVar extends Base {
  readonly kind: "local";
  readonly isFinal: boolean;
  readonly type: TypeNode | "var";
  readonly decls: readonly Declarator[];
}
export interface ExprStmt extends Base {
  readonly kind: "expr";
  readonly expr: Expr;
}
export interface If extends Base {
  readonly kind: "if";
  readonly cond: Expr;
  readonly then: Stmt;
  readonly else: Stmt | null;
}
export interface While extends Base {
  readonly kind: "while";
  readonly cond: Expr;
  readonly body: Stmt;
}
export interface DoWhile extends Base {
  readonly kind: "do";
  readonly cond: Expr;
  readonly body: Stmt;
  readonly condLine: number;
}
export interface For extends Base {
  readonly kind: "for";
  readonly init: LocalVar | readonly Expr[] | null;
  readonly cond: Expr | null;
  readonly update: readonly Expr[];
  readonly body: Stmt;
}
export interface ForEach extends Base {
  readonly kind: "foreach";
  readonly type: TypeNode | "var";
  readonly name: string;
  readonly iterable: Expr;
  readonly body: Stmt;
}
export interface Return extends Base {
  readonly kind: "return";
  readonly value: Expr | null;
}
export interface Break extends Base {
  readonly kind: "break";
  readonly label: string | null;
}
export interface Continue extends Base {
  readonly kind: "continue";
  readonly label: string | null;
}
export interface Throw extends Base {
  readonly kind: "throw";
  readonly value: Expr;
}
export interface Catch {
  readonly types: readonly TypeNode[];
  readonly name: string;
  readonly body: Block;
  readonly line: number;
}
export interface Try extends Base {
  readonly kind: "try";
  readonly body: Block;
  readonly catches: readonly Catch[];
  readonly fin: Block | null;
}
export interface SwitchCase {
  /** null = default */
  readonly labels: readonly Expr[] | null;
  readonly body: readonly Stmt[];
  readonly arrow: boolean;
  readonly line: number;
}
export interface Switch extends Base {
  readonly kind: "switch";
  readonly subject: Expr;
  readonly cases: readonly SwitchCase[];
}
export interface Labeled extends Base {
  readonly kind: "labeled";
  readonly label: string;
  readonly body: Stmt;
}
export interface Empty extends Base {
  readonly kind: "empty";
}
/** this(...) or super(...) at the start of a constructor. */
export interface CtorCall extends Base {
  readonly kind: "ctorcall";
  readonly target: "this" | "super";
  readonly args: readonly Expr[];
}

// ---------------------------------------------------------------- expressions

export type Expr =
  | Lit
  | Name
  | Field
  | Index
  | Call
  | New
  | NewArray
  | Unary
  | IncDec
  | Binary
  | Assign
  | Cond
  | Cast
  | InstanceOf
  | Lambda
  | MethodRef
  | This
  | ArrayInit;

export interface Lit extends Base {
  readonly kind: "lit";
  readonly type: "int" | "long" | "double" | "float" | "char" | "String" | "boolean" | "null";
  readonly value: number | string | boolean | null;
  readonly text: string;
}
export interface Name extends Base {
  readonly kind: "name";
  readonly name: string;
}
export interface Field extends Base {
  readonly kind: "field";
  readonly target: Expr;
  readonly name: string;
}
export interface Index extends Base {
  readonly kind: "index";
  readonly target: Expr;
  readonly index: Expr;
}
export interface Call extends Base {
  readonly kind: "call";
  readonly target: Expr | null;
  readonly name: string;
  readonly args: readonly Expr[];
  /** true for super.method(...) */
  readonly isSuper?: boolean;
}
export interface New extends Base {
  readonly kind: "new";
  readonly type: TypeNode;
  readonly args: readonly Expr[];
}
export interface NewArray extends Base {
  readonly kind: "newarray";
  readonly elem: TypeNode; // element type without dims
  readonly sizes: readonly Expr[];
  readonly dims: number; // total dims
  readonly init: ArrayInit | null;
}
export interface ArrayInit extends Base {
  readonly kind: "arrayinit";
  readonly items: readonly (Expr | ArrayInit)[];
}
export interface Unary extends Base {
  readonly kind: "unary";
  readonly op: "-" | "+" | "!" | "~";
  readonly expr: Expr;
}
export interface IncDec extends Base {
  readonly kind: "incdec";
  readonly op: "++" | "--";
  readonly prefix: boolean;
  readonly target: Expr;
}
export interface Binary extends Base {
  readonly kind: "binary";
  readonly op: string;
  readonly left: Expr;
  readonly right: Expr;
}
export interface Assign extends Base {
  readonly kind: "assign";
  readonly op: string; // "=", "+=", ...
  readonly target: Expr;
  readonly value: Expr;
}
export interface Cond extends Base {
  readonly kind: "cond";
  readonly test: Expr;
  readonly then: Expr;
  readonly else: Expr;
}
export interface Cast extends Base {
  readonly kind: "cast";
  readonly type: TypeNode;
  readonly expr: Expr;
}
export interface InstanceOf extends Base {
  readonly kind: "instanceof";
  readonly expr: Expr;
  readonly type: TypeNode;
  readonly bind: string | null;
}
export interface Lambda extends Base {
  readonly kind: "lambda";
  readonly params: readonly { name: string; type: TypeNode | null }[];
  readonly body: Expr | Block;
}
export interface MethodRef extends Base {
  readonly kind: "methodref";
  readonly target: Expr | TypeNode;
  readonly name: string;
}
export interface This extends Base {
  readonly kind: "this";
}
