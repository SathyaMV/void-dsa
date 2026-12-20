import { randInt } from "../kit";
import type { InputSchema } from "../types";
import { parseIntList, parseIntValue } from "./searching";

export interface ListInput2 {
  readonly values: readonly number[];
  /** Search target / value to insert / value to delete. */
  readonly value: number;
  /** Insert position (0 = new head). */
  readonly index: number;
}

export const linkedSchema: InputSchema<ListInput2> = {
  fields: [
    { key: "values", label: "List values (head first)", placeholder: "4, 8, 15, 16, 23", hint: "1 to 8 numbers between -99 and 99." },
    { key: "value", label: "Value (search / insert / delete)", placeholder: "15" },
    { key: "index", label: "Insert position", placeholder: "2", hint: "0 inserts a new head; the list length appends at the end." },
  ],
  toRaw: (i) => ({ values: i.values.join(", "), value: String(i.value), index: String(i.index) }),
  parse: (raw) => {
    const v = parseIntList(raw.values ?? "");
    const val = parseIntValue(raw.value ?? "");
    const idx = parseIntValue(raw.index ?? "");
    const errors: Record<string, string> = {};
    if ("error" in v) errors.values = v.error;
    else if (v.values.length > 8) errors.values = "Use at most 8 nodes so they fit on screen.";
    if ("error" in val) errors.value = val.error;
    if ("error" in idx) errors.index = idx.error;
    else if (!("error" in v) && (idx.value < 0 || idx.value > v.values.length)) errors.index = `Position must be between 0 and ${v.values.length}.`;
    if (Object.keys(errors).length || "error" in v || "error" in val || "error" in idx) return { ok: false, errors };
    return { ok: true, input: { values: v.values, value: val.value, index: idx.value } };
  },
  random: (size, rand = Math.random) => {
    const n = Math.max(1, Math.min(8, size));
    const values = Array.from({ length: n }, () => randInt(rand, 1, 50));
    const value = rand() < 0.7 ? (values[randInt(rand, 0, n - 1)] as number) : randInt(rand, 51, 60);
    return { values, value, index: randInt(rand, 0, n) };
  },
  sizeRange: [1, 8],
  sizeLabel: "list length",
};
