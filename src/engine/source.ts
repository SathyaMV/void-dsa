/**
 * Step markers tie lines of real source code to logical step ids.
 *
 *   JS / Java:  const mid = Math.floor((left + right) / 2); // @step compute-mid
 *   Python:     mid = (left + right) // 2  # @step compute-mid
 *
 * One line may carry several ids (e.g. a for-loop's init / check / increment).
 * Markers are stripped before the code is shown.
 */

const MARKER = /\s*(?:\/\/|#)\s*@step\s+([\w-]+(?:\s+[\w-]+)*)\s*$/;

export interface ParsedSource {
  /** Clean code as displayed (markers removed, trailing newline trimmed). */
  readonly code: string;
  /** stepId -> 1-based line number. */
  readonly lineOf: Readonly<Record<string, number>>;
  /** 1-based line number -> step ids on that line. */
  readonly stepsOn: Readonly<Record<number, readonly string[]>>;
}

export function parseSource(raw: string): ParsedSource {
  const lines = raw.replace(/\r\n/g, "\n").replace(/\n+$/, "").split("\n");
  const lineOf: Record<string, number> = {};
  const stepsOn: Record<number, string[]> = {};
  const clean = lines.map((line, i) => {
    const m = MARKER.exec(line);
    if (!m || m[1] === undefined) return line.replace(/\s+$/, "");
    const ids = m[1].split(/\s+/);
    for (const id of ids) {
      if (id in lineOf) throw new Error(`Step "${id}" is marked on more than one line (${lineOf[id]} and ${i + 1}).`);
      lineOf[id] = i + 1;
    }
    stepsOn[i + 1] = ids;
    return line.slice(0, m.index).replace(/\s+$/, "");
  });
  return { code: clean.join("\n"), lineOf, stepsOn };
}
