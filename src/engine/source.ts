/**
 * Step markers tie lines of real source code to logical step ids.
 *
 *   JS / Java:  const mid = Math.floor((left + right) / 2); // @step compute-mid
 *   Python:     mid = (left + right) // 2  # @step compute-mid
 *
 * One line may carry several ids. A step that needs several lines in one language
 * (a Java swap through a temp variable) marks the extra lines with `@step+ id`;
 * the whole range is highlighted.
 * Markers are stripped before the code is shown.
 */

const MARKER = /\s*(?:\/\/|#)\s*@step(\+?)\s+([\w-]+(?:\s+[\w-]+)*)\s*$/;

export interface ParsedSource {
  /** Clean code as displayed (markers removed, trailing newline trimmed). */
  readonly code: string;
  /** stepId -> first (1-based) line. */
  readonly lineOf: Readonly<Record<string, number>>;
  /** stepId -> [first, last] line, inclusive. */
  readonly rangeOf: Readonly<Record<string, readonly [number, number]>>;
  /** 1-based line -> step ids on that line (including continuation lines). */
  readonly stepsOn: Readonly<Record<number, readonly string[]>>;
  /** 1-based line -> step ids that START on that line (what actually executes there). */
  readonly startsOn: Readonly<Record<number, readonly string[]>>;
}

export function parseSource(raw: string): ParsedSource {
  const lines = raw.replace(/\r\n/g, "\n").replace(/\n+$/, "").split("\n");
  const lineOf: Record<string, number> = {};
  const rangeOf: Record<string, [number, number]> = {};
  const stepsOn: Record<number, string[]> = {};
  const startsOn: Record<number, string[]> = {};
  const clean = lines.map((line, i) => {
    const m = MARKER.exec(line);
    if (!m || m[2] === undefined) return line.replace(/\s+$/, "");
    const n = i + 1;
    const continuation = m[1] === "+";
    for (const id of m[2].split(/\s+/)) {
      if (continuation) {
        const r = rangeOf[id];
        if (!r) throw new Error(`"@step+ ${id}" on line ${n} has no starting "@step ${id}" above it.`);
        r[1] = n;
      } else {
        if (id in lineOf) throw new Error(`Step "${id}" is marked on more than one line (${lineOf[id]} and ${n}).`);
        lineOf[id] = n;
        rangeOf[id] = [n, n];
        (startsOn[n] ??= []).push(id);
      }
      (stepsOn[n] ??= []).push(id);
    }
    return line.slice(0, m.index).replace(/\s+$/, "");
  });
  return { code: clean.join("\n"), lineOf, rangeOf, stepsOn, startsOn };
}
