/**
 * Instruments a learner's JavaScript so every executed line is recorded.
 *
 * The code is parsed with acorn and changed only by inserting text at node
 * positions, so line numbers and everything the learner wrote stay intact:
 *
 *   let mid = (left + right) >> 1;     →  $$s(7, () => [["left", () => left, ""], ...]); let mid = ...
 *   while (left <= right) {            →  while (($$s(5, …), $$c(left <= right))) {
 *   return mid;                        →  return $$r(9, (mid));
 *   function f(a) { … }                →  function f(a) { $$enter("f", 3); try { … } finally { $$leave(); } }
 *
 * Only code inside functions is traced; top-level code (class and function
 * definitions, a test call the learner left in) runs without steps.
 */
import { parse, type Node } from "acorn";

// acorn's estree types are loose; we only touch a few well-known fields.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

export interface InstrumentResult {
  code: string;
  /** Top-level names (functions, classes, variables) the harness can call. */
  exports: string[];
}

export class JsSyntaxError extends Error {
  constructor(
    message: string,
    public readonly line: number,
    public readonly col: number,
  ) {
    super(message);
  }
}

interface Insert {
  pos: number;
  text: string;
  /** Tie-breaker for inserts at the same position: lower goes first. */
  order: number;
}

let seq = 0;

export function instrumentJs(source: string): InstrumentResult {
  let ast: N;
  try {
    ast = parse(source, { ecmaVersion: "latest", sourceType: "script", locations: true, allowReturnOutsideFunction: false });
  } catch (err) {
    const e = err as SyntaxError & { loc?: { line: number; column: number } };
    const msg = e.message.replace(/\s*\(\d+:\d+\)$/, "");
    throw new JsSyntaxError(msg, e.loc?.line ?? 1, (e.loc?.column ?? 0) + 1);
  }

  const inserts: Insert[] = [];
  const at = (pos: number, text: string, order = 0) => inserts.push({ pos, text, order: order * 1e6 + seq++ });
  const exports: string[] = [];

  const varsThunk = (names: readonly string[], withThis: boolean) => {
    const parts = names.map((n) => `[${JSON.stringify(n)}, () => ${n}, ""]`);
    if (withThis) parts.unshift(`["this", () => this, ""]`);
    return `() => [${parts.join(", ")}]`;
  };

  /** Identifiers bound by a pattern (let {a, b: [c]} = …). */
  const patternNames = (p: N, out: string[] = []): string[] => {
    if (!p) return out;
    switch (p.type) {
      case "Identifier":
        out.push(p.name);
        break;
      case "ArrayPattern":
        for (const e of p.elements) patternNames(e, out);
        break;
      case "ObjectPattern":
        for (const prop of p.properties) patternNames(prop.type === "RestElement" ? prop.argument : prop.value, out);
        break;
      case "AssignmentPattern":
        patternNames(p.left, out);
        break;
      case "RestElement":
        patternNames(p.argument, out);
        break;
    }
    return out;
  };

  interface Ctx {
    names: string[];
    inFunction: boolean;
    withThis: boolean;
  }

  const step = (node: N, ctx: Ctx) => `$$s(${node.loc.start.line}, ${varsThunk(ctx.names, ctx.withThis)});`;

  /** A statement in a single-statement slot (if/loop body) gets braces so we can add code before it. */
  const visitSlot = (node: N, ctx: Ctx) => {
    if (!node) return;
    if (node.type === "BlockStatement") return visitStatement(node, ctx);
    if (!ctx.inFunction) return visitStatement(node, ctx);
    at(node.start, "{ ", -1);
    visitStatement(node, ctx);
    at(node.end, " }", 1);
  };

  const visitList = (stmts: readonly N[], parent: Ctx) => {
    const ctx: Ctx = { ...parent, names: [...parent.names] };
    for (const s of stmts) {
      visitStatement(s, ctx);
      if (s.type === "VariableDeclaration") for (const d of s.declarations) for (const n of patternNames(d.id)) if (!ctx.names.includes(n)) ctx.names.push(n);
    }
  };

  const visitFunction = (fn: N, name: string, outer: Ctx, isMethod: boolean) => {
    const params: string[] = [];
    for (const p of fn.params) patternNames(p, params);
    if (fn.body.type !== "BlockStatement") {
      // Expression-bodied arrows (comparators, small lambdas) run untraced.
      visitExpression(fn.body, { ...outer, inFunction: false });
      return;
    }
    if (fn.async || fn.generator) throw new JsSyntaxError("async functions and generators aren't supported here", fn.loc.start.line, fn.loc.start.column + 1);
    const ctx: Ctx = { names: params, inFunction: true, withThis: isMethod };
    const line = fn.loc.start.line;
    at(fn.body.start + 1, ` $$enter(${JSON.stringify(name)}, ${line}); try {`, -2);
    at(fn.body.end - 1, `} catch ($$e) { $$x(); throw $$e; } finally { $$leave(); } `, 2);
    visitList(fn.body.body, ctx);
  };

  const visitStatement = (node: N, ctx: Ctx): void => {
    if (!node) return;
    const traced = ctx.inFunction;
    switch (node.type) {
      case "BlockStatement":
        visitList(node.body, ctx);
        return;
      case "FunctionDeclaration":
        if (!ctx.inFunction) exports.push(node.id.name);
        visitFunction(node, node.id.name, ctx, false);
        return;
      case "ClassDeclaration":
        if (!ctx.inFunction) exports.push(node.id.name);
        visitClass(node, ctx);
        return;
      case "VariableDeclaration":
        if (!ctx.inFunction) for (const d of node.declarations) exports.push(...patternNames(d.id));
        if (traced) at(node.start, step(node, ctx));
        for (const d of node.declarations) if (d.init) visitExpression(d.init, ctx);
        return;
      case "ExpressionStatement":
        if (traced && !node.directive) at(node.start, step(node, ctx));
        visitExpression(node.expression, ctx);
        return;
      case "ReturnStatement":
        if (traced) {
          at(node.start, step(node, ctx));
          const line = node.loc.start.line;
          if (node.argument) {
            at(node.argument.start, `$$r(${line}, (`, -1);
            at(node.argument.end, `))`, 1);
            visitExpression(node.argument, ctx);
          } else {
            at(node.start + "return".length, ` $$r(${line}, undefined)`);
          }
        } else if (node.argument) visitExpression(node.argument, ctx);
        return;
      case "IfStatement":
        if (traced) {
          at(node.start, step(node, ctx));
          at(node.test.start, "$$c(", -1);
          at(node.test.end, ")", 1);
        }
        visitExpression(node.test, ctx);
        visitSlot(node.consequent, ctx);
        if (node.alternate) visitSlot(node.alternate, ctx);
        return;
      case "WhileStatement":
        if (traced) {
          at(node.test.start, `(${step(node, ctx).slice(0, -1)}, $$c(`, -1);
          at(node.test.end, `))`, 1);
        }
        visitExpression(node.test, ctx);
        visitSlot(node.body, ctx);
        return;
      case "DoWhileStatement":
        if (traced) {
          at(node.test.start, `(${step(node.test, ctx).slice(0, -1)}, $$c(`, -1);
          at(node.test.end, `))`, 1);
        }
        visitSlot(node.body, ctx);
        visitExpression(node.test, ctx);
        return;
      case "ForStatement": {
        const inner: Ctx = { ...ctx, names: [...ctx.names] };
        if (node.init?.type === "VariableDeclaration") {
          for (const d of node.init.declarations) {
            if (d.init) visitExpression(d.init, ctx);
            inner.names.push(...patternNames(d.id));
          }
        } else if (node.init) visitExpression(node.init, ctx);
        if (traced) {
          if (node.test) {
            at(node.test.start, `(${step(node, inner).slice(0, -1)}, $$c(`, -1);
            at(node.test.end, `))`, 1);
          } else {
            // for (;;): add a test that records the step and is always true.
            const semi = source.indexOf(";", node.init ? node.init.end : node.start + 4);
            at(semi + 1, ` (${step(node, inner).slice(0, -1)}, true)`);
          }
        }
        if (traced && node.update) {
          at(node.update.start, `(${step(node, inner).slice(0, -1)}, `, -1);
          at(node.update.end, `)`, 1);
        }
        if (node.test) visitExpression(node.test, inner);
        if (node.update) visitExpression(node.update, inner);
        visitSlot(node.body, inner);
        return;
      }
      case "ForOfStatement":
      case "ForInStatement": {
        visitExpression(node.right, ctx);
        const inner: Ctx = { ...ctx, names: [...ctx.names] };
        if (node.left.type === "VariableDeclaration") for (const d of node.left.declarations) inner.names.push(...patternNames(d.id));
        if (traced) {
          if (node.body.type === "BlockStatement") at(node.body.start + 1, ` ${step(node, inner)}`, -1);
          else {
            at(node.body.start, `{ ${step(node, inner)} `, -1);
            at(node.body.end, " }", 1);
          }
        }
        if (node.body.type === "BlockStatement") visitList(node.body.body, inner);
        else visitStatement(node.body, inner);
        return;
      }
      case "SwitchStatement":
        if (traced) at(node.start, step(node, ctx));
        visitExpression(node.discriminant, ctx);
        for (const c of node.cases) {
          if (c.test) visitExpression(c.test, ctx);
          visitList(c.consequent, ctx);
        }
        return;
      case "ThrowStatement":
        if (traced) at(node.start, step(node, ctx));
        visitExpression(node.argument, ctx);
        return;
      case "BreakStatement":
      case "ContinueStatement":
        if (traced) at(node.start, step(node, ctx));
        return;
      case "TryStatement":
        visitStatement(node.block, ctx);
        if (node.handler) {
          const inner: Ctx = { ...ctx, names: [...ctx.names, ...patternNames(node.handler.param)] };
          visitStatement(node.handler.body, inner);
        }
        if (node.finalizer) visitStatement(node.finalizer, ctx);
        return;
      case "LabeledStatement":
        visitStatement(node.body, ctx);
        return;
      case "EmptyStatement":
      case "DebuggerStatement":
        return;
      default:
        return;
    }
  };

  const visitClass = (node: N, ctx: Ctx) => {
    const cls = node.id?.name ?? "class";
    for (const m of node.body.body) {
      if (m.type === "MethodDefinition") {
        const name = m.kind === "constructor" ? `new ${cls}` : `${cls}.${m.key.name ?? "method"}`;
        visitFunction(m.value, name, ctx, !m.static);
      } else if (m.type === "PropertyDefinition" && m.value) visitExpression(m.value, ctx);
    }
  };

  /** Find nested functions inside expressions. */
  const visitExpression = (node: N, ctx: Ctx): void => {
    if (!node || typeof node !== "object") return;
    switch (node.type) {
      case "FunctionExpression":
        visitFunction(node, node.id?.name ?? "function", ctx, false);
        return;
      case "ArrowFunctionExpression":
        visitFunction(node, "arrow function", ctx, false);
        return;
      case "ClassExpression":
        visitClass(node, ctx);
        return;
    }
    for (const key of Object.keys(node)) {
      if (key === "loc" || key === "start" || key === "end" || key === "type") continue;
      const v = node[key];
      if (Array.isArray(v)) {
        for (const c of v) if (c && typeof c.type === "string") visitExpression(c, ctx);
      } else if (v && typeof v === "object" && typeof (v as Node).type === "string") visitExpression(v, ctx);
    }
  };

  visitList(ast.body, { names: [], inFunction: false, withThis: false });

  inserts.sort((a, b) => a.pos - b.pos || a.order - b.order);
  let out = "";
  let last = 0;
  for (const ins of inserts) {
    out += source.slice(last, ins.pos) + ins.text;
    last = ins.pos;
  }
  out += source.slice(last);
  return { code: out, exports: [...new Set(exports)] };
}
