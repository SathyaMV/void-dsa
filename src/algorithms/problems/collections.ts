import { randInt } from "../kit";
import type { InputSchema } from "../types";

export interface OpsInput {
  readonly ops: readonly string[];
  readonly vals: readonly number[];
}

/** Parses "push 3, pop, peek" style operation lists and checks they never read from an empty container. */
function opsSchema(kind: "stack" | "queue"): InputSchema<OpsInput> {
  const add = kind === "stack" ? "push" : "enqueue";
  const remove = kind === "stack" ? "pop" : "dequeue";
  const look = kind === "stack" ? "peek" : "front";
  return {
    fields: [{ key: "ops", label: "Operations", placeholder: kind === "stack" ? "push 3, push 5, pop, push 7, peek" : "enqueue 3, enqueue 5, dequeue, enqueue 7, front", hint: `Up to 10 of: ${add} <number>, ${remove}, ${look}.` }],
    toRaw: (i) => ({ ops: i.ops.map((o, k) => (o === add ? `${o} ${i.vals[k]}` : o)).join(", ") }),
    parse: (raw) => {
      const parts = (raw.ops ?? "").split(",").map((p) => p.trim().toLowerCase()).filter(Boolean);
      if (parts.length === 0 || parts.length > 10) return { ok: false, errors: { ops: "Give 1 to 10 operations." } };
      const ops: string[] = [];
      const vals: number[] = [];
      let size = 0;
      for (const p of parts) {
        const m = new RegExp(`^(${add})\\s+(-?\\d+)$|^(${remove}|${look})$`).exec(p);
        if (!m) return { ok: false, errors: { ops: `"${p}" isn't one of: ${add} <number>, ${remove}, ${look}.` } };
        if (m[1]) {
          const v = Number(m[2]);
          if (Math.abs(v) > 99) return { ok: false, errors: { ops: "Keep values between -99 and 99." } };
          ops.push(add);
          vals.push(v);
          size++;
        } else {
          if (size === 0) return { ok: false, errors: { ops: `"${p}" would run on an empty ${kind}.` } };
          ops.push(m[3] as string);
          vals.push(0);
          if (m[3] === remove) size--;
        }
      }
      return { ok: true, input: { ops, vals } };
    },
    random: (n, rand = Math.random) => {
      const count = Math.max(1, Math.min(10, n));
      const ops: string[] = [];
      const vals: number[] = [];
      let size = 0;
      for (let k = 0; k < count; k++) {
        const r = rand();
        if (size === 0 || r < 0.5) {
          ops.push(add);
          vals.push(randInt(rand, 1, 99));
          size++;
        } else {
          const op = r < 0.8 ? remove : look;
          ops.push(op);
          vals.push(0);
          if (op === remove) size--;
        }
      }
      return { ops, vals };
    },
    sizeRange: [1, 10],
    sizeLabel: "operations",
  };
}

export const stackOpsSchema = opsSchema("stack");
export const queueOpsSchema = opsSchema("queue");

export interface BracketInput {
  readonly s: string;
}

export const bracketSchema: InputSchema<BracketInput> = {
  fields: [{ key: "s", label: "Brackets", placeholder: "{[()()]}", hint: "1 to 16 of the characters ( ) [ ] { }." }],
  toRaw: (i) => ({ s: i.s }),
  parse: (raw) => {
    const s = (raw.s ?? "").replace(/\s+/g, "");
    return /^[()[\]{}]{1,16}$/.test(s) ? { ok: true, input: { s } } : { ok: false, errors: { s: "Use 1 to 16 of ( ) [ ] { } only." } };
  },
  random: (n, rand = Math.random) => {
    const len = Math.max(1, Math.min(16, n));
    const pairs = ["()", "[]", "{}"];
    let s = "";
    const st: string[] = [];
    while (s.length < len) {
      if (st.length && (rand() < 0.45 || s.length + st.length >= len)) s += st.pop();
      else {
        const p = pairs[randInt(rand, 0, 2)] as string;
        s += p[0];
        st.push(p[1] as string);
      }
    }
    if (rand() < 0.35) {
      const k = randInt(rand, 0, s.length - 1);
      s = s.slice(0, k) + "([{)]}"[randInt(rand, 0, 5)] + s.slice(k + 1);
    }
    return { s: s.slice(0, len) };
  },
  sizeRange: [1, 16],
  sizeLabel: "string length",
};

export interface WordsInput {
  readonly words: readonly string[];
  readonly size: number;
}

export const wordsSchema: InputSchema<WordsInput> = {
  fields: [
    { key: "words", label: "Words", placeholder: "cat, dog, cat, bird, dog, cat", hint: "1 to 8 words, lowercase letters only, up to 6 letters each." },
    { key: "size", label: "Number of buckets", placeholder: "5", hint: "2 to 7. Fewer buckets means more collisions." },
  ],
  toRaw: (i) => ({ words: i.words.join(", "), size: String(i.size) }),
  parse: (raw) => {
    const words = (raw.words ?? "").split(/[,\s]+/).map((w) => w.trim().toLowerCase()).filter(Boolean);
    const errors: Record<string, string> = {};
    if (words.length < 1 || words.length > 8) errors.words = "Give 1 to 8 words.";
    else if (!words.every((w) => /^[a-z]{1,6}$/.test(w))) errors.words = "Words must be 1 to 6 lowercase letters.";
    const size = Number((raw.size ?? "").trim());
    if (!Number.isInteger(size) || size < 2 || size > 7) errors.size = "Use 2 to 7 buckets.";
    return Object.keys(errors).length ? { ok: false, errors } : { ok: true, input: { words, size } };
  },
  random: (n, rand = Math.random) => {
    const pool = ["cat", "dog", "bird", "fish", "ant", "bee", "owl", "fox"];
    const count = Math.max(1, Math.min(8, n));
    return { words: Array.from({ length: count }, () => pool[randInt(rand, 0, 5)] as string), size: randInt(rand, 3, 5) };
  },
  sizeRange: [1, 8],
  sizeLabel: "words",
};
