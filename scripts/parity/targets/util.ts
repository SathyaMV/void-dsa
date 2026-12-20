import { seeded } from "../../../src/algorithms/kit";
import type { InputSchema } from "../../../src/algorithms/types";

/** Edge cases first, then reproducible random inputs across the whole size range. */
export function makeCases<I>(schema: InputSchema<I>, extra: I[] = [], count = 80, seed = 7): I[] {
  const rand = seeded(seed);
  const [lo, hi] = schema.sizeRange;
  const out: I[] = [...extra];
  for (let k = 0; k < count; k++) out.push(schema.random(lo + Math.floor(rand() * (hi - lo + 1)), rand));
  return out.map((c) => JSON.parse(JSON.stringify(c)) as I);
}
