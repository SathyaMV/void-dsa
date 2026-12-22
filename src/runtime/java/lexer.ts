/** Tokenizer for the Java subset VoidDSA runs. */

export type TokKind = "id" | "kw" | "int" | "long" | "double" | "float" | "char" | "string" | "op" | "eof";

export interface Token {
  readonly kind: TokKind;
  readonly text: string;
  /** Decoded literal value (numbers, chars, strings). */
  readonly value?: number | string;
  readonly line: number;
  readonly col: number;
  readonly pos: number;
}

export class JavaCompileError extends Error {
  constructor(
    message: string,
    public readonly line: number,
    public readonly col: number,
    public readonly hint?: string,
    public readonly kind: "syntax" | "compile" | "unsupported" = "compile",
  ) {
    super(message);
  }
}

export const KEYWORDS = new Set([
  "abstract", "assert", "boolean", "break", "byte", "case", "catch", "char", "class", "const", "continue", "default", "do", "double",
  "else", "enum", "extends", "final", "finally", "float", "for", "goto", "if", "implements", "import", "instanceof", "int", "interface",
  "long", "native", "new", "package", "private", "protected", "public", "return", "short", "static", "strictfp", "super", "switch",
  "synchronized", "this", "throw", "throws", "transient", "try", "void", "volatile", "while", "true", "false", "null", "var", "record",
]);

// Longest first so ">>>=" wins over ">>" and ">".
const OPS = [">>>=", "<<=", ">>=", ">>>", "...", "->", "::", "++", "--", "&&", "||", "==", "!=", "<=", ">=", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<", ">>",
  "(", ")", "{", "}", "[", "]", ";", ",", ".", "@", "=", "<", ">", "!", "~", "?", ":", "+", "-", "*", "/", "&", "|", "^", "%"];

const ESC: Record<string, string> = { n: "\n", t: "\t", r: "\r", b: "\b", f: "\f", s: " ", "0": "\0", "'": "'", '"': '"', "\\": "\\" };

export function tokenize(src: string): Token[] {
  const toks: Token[] = [];
  let i = 0;
  let line = 1;
  let lineStart = 0;
  const err = (msg: string, at = i): never => {
    throw new JavaCompileError(msg, line, at - lineStart + 1, undefined, "syntax");
  };
  const push = (kind: TokKind, text: string, start: number, value?: number | string) =>
    toks.push({ kind, text, line, col: start - lineStart + 1, pos: start, ...(value !== undefined ? { value } : {}) });

  const readEscape = (): string => {
    // i points at the char after '\'
    const c = src[i];
    if (c === "u") {
      while (src[i] === "u") i++;
      const hex = src.slice(i, i + 4);
      if (!/^[0-9a-fA-F]{4}$/.test(hex)) err("illegal unicode escape");
      i += 4;
      return String.fromCharCode(parseInt(hex, 16));
    }
    if (c !== undefined && /[0-7]/.test(c)) {
      let oct = "";
      while (oct.length < 3 && src[i] !== undefined && /[0-7]/.test(src[i]!)) oct += src[i++];
      return String.fromCharCode(parseInt(oct, 8));
    }
    if (c === undefined || !(c in ESC)) err("illegal escape character");
    i++;
    return ESC[c!]!;
  };

  while (i < src.length) {
    const c = src[i]!;
    if (c === "\n") {
      i++;
      line++;
      lineStart = i;
      continue;
    }
    if (c === " " || c === "\t" || c === "\r" || c === "\f") {
      i++;
      continue;
    }
    if (c === "/" && src[i + 1] === "/") {
      while (i < src.length && src[i] !== "\n") i++;
      continue;
    }
    if (c === "/" && src[i + 1] === "*") {
      const startLine = line;
      i += 2;
      while (i < src.length && !(src[i] === "*" && src[i + 1] === "/")) {
        if (src[i] === "\n") {
          line++;
          lineStart = i + 1;
        }
        i++;
      }
      if (i >= src.length) throw new JavaCompileError("unclosed comment", startLine, 1, undefined, "syntax");
      i += 2;
      continue;
    }
    const start = i;
    if (/[A-Za-z_$]/.test(c)) {
      while (i < src.length && /[A-Za-z0-9_$]/.test(src[i]!)) i++;
      const text = src.slice(start, i);
      push(KEYWORDS.has(text) ? "kw" : "id", text, start);
      continue;
    }
    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(src[i + 1] ?? ""))) {
      let text: string;
      if (c === "0" && /[xX]/.test(src[i + 1] ?? "")) {
        i += 2;
        while (/[0-9a-fA-F_]/.test(src[i] ?? "")) i++;
        text = src.slice(start, i);
        const long = /[lL]/.test(src[i] ?? "");
        if (long) i++;
        const v = parseInt(text.slice(2).replace(/_/g, ""), 16);
        push(long ? "long" : "int", src.slice(start, i), start, long ? v : v | 0);
        continue;
      }
      if (c === "0" && /[bB]/.test(src[i + 1] ?? "")) {
        i += 2;
        while (/[01_]/.test(src[i] ?? "")) i++;
        text = src.slice(start, i);
        const long = /[lL]/.test(src[i] ?? "");
        if (long) i++;
        const v = parseInt(text.slice(2).replace(/_/g, ""), 2);
        push(long ? "long" : "int", src.slice(start, i), start, long ? v : v | 0);
        continue;
      }
      while (/[0-9_]/.test(src[i] ?? "")) i++;
      let isFloat = false;
      if (src[i] === "." && /[0-9]/.test(src[i + 1] ?? "")) {
        isFloat = true;
        i++;
        while (/[0-9_]/.test(src[i] ?? "")) i++;
      } else if (src[i] === "." && !/[A-Za-z_.]/.test(src[i + 1] ?? "")) {
        isFloat = true; // "1."
        i++;
      }
      if (/[eE]/.test(src[i] ?? "")) {
        isFloat = true;
        i++;
        if (/[+-]/.test(src[i] ?? "")) i++;
        if (!/[0-9]/.test(src[i] ?? "")) err("malformed floating-point literal");
        while (/[0-9_]/.test(src[i] ?? "")) i++;
      }
      text = src.slice(start, i).replace(/_/g, "");
      const suffix = src[i] ?? "";
      if (/[fF]/.test(suffix)) {
        i++;
        push("float", src.slice(start, i), start, parseFloat(text));
      } else if (/[dD]/.test(suffix)) {
        i++;
        push("double", src.slice(start, i), start, parseFloat(text));
      } else if (/[lL]/.test(suffix)) {
        if (isFloat) err("malformed number");
        i++;
        push("long", src.slice(start, i), start, Number(text));
      } else if (isFloat) push("double", text, start, parseFloat(text));
      else {
        const v = Number(text);
        if (v > 2147483648) err(`integer number too large: ${text}`, start);
        push("int", text, start, v);
      }
      continue;
    }
    if (c === "'") {
      i++;
      let v: string;
      if (src[i] === "\\") {
        i++;
        v = readEscape();
      } else {
        if (src[i] === "'" || src[i] === "\n" || src[i] === undefined) err("empty character literal");
        v = src[i++]!;
      }
      if (src[i] !== "'") err("unclosed character literal");
      i++;
      push("char", src.slice(start, i), start, v);
      continue;
    }
    if (c === '"') {
      if (src.startsWith('"""', i)) err("text blocks aren't supported here");
      i++;
      let v = "";
      while (src[i] !== '"') {
        if (src[i] === undefined || src[i] === "\n") err("unclosed string literal", start);
        if (src[i] === "\\") {
          i++;
          v += readEscape();
        } else v += src[i++];
      }
      i++;
      push("string", src.slice(start, i), start, v);
      continue;
    }
    const op = OPS.find((o) => src.startsWith(o, i));
    if (!op) err(`illegal character: '${c}'`);
    i += op!.length;
    push("op", op!, start);
  }
  toks.push({ kind: "eof", text: "<end of file>", line, col: i - lineStart + 1, pos: i });
  return toks;
}
