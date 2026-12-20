import { randInt } from "../kit";
import type { InputSchema } from "../types";
import { parseIntList } from "./searching";

export interface SortInput {
  readonly arr: readonly number[];
}

export const sortInputSchema: InputSchema<SortInput> = {
  fields: [{ key: "arr", label: "Array", placeholder: "38, 27, 43, 3, 9, 82, 10", hint: "2 to 12 whole numbers from 0 to 99." }],
  toRaw: (i) => ({ arr: i.arr.join(", ") }),
  parse: (raw) => {
    const r = parseIntList(raw.arr ?? "");
    if ("error" in r) return { ok: false, errors: { arr: r.error } };
    if (r.values.length < 2 || r.values.length > 12) return { ok: false, errors: { arr: "Use 2 to 12 numbers." } };
    if (r.values.some((x) => x < 0 || x > 99)) return { ok: false, errors: { arr: "Keep numbers between 0 and 99 so the bars stay readable." } };
    return { ok: true, input: { arr: r.values } };
  },
  random: (size, rand = Math.random) => ({ arr: Array.from({ length: Math.max(2, size) }, () => randInt(rand, 1, 99)) }),
  sizeRange: [2, 12],
  sizeLabel: "array length",
};
