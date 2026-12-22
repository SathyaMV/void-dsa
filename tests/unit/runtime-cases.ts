import type { PROBLEMS } from "../../src/algorithms/catalog";
import { seeded } from "../../src/algorithms/kit";

/** The default input plus reproducible random inputs, fixed up to satisfy preconditions. */
export function casesFor(p: (typeof PROBLEMS)[number], a: (typeof PROBLEMS)[number]["approaches"][number], n = 12) {
  const rand = seeded(11);
  const inputs: unknown[] = [p.defaultInput];
  for (let k = 0; k < n; k++) {
    const [lo, hi] = p.input.sizeRange;
    inputs.push(p.input.random(lo + Math.floor(rand() * (hi - lo + 1)), rand));
  }
  return inputs.map((i) => (a.precondition?.(i) && a.fix ? a.fix.apply(i) : i)).filter((i) => !a.precondition?.(i));
}

