/**
 * Pure cursor logic over a trace. The store holds the state; these functions
 * decide what each control does, so they are trivially unit-testable.
 */

export const SPEEDS = [0.5, 1, 1.5, 2] as const;
export type Speed = (typeof SPEEDS)[number];

/** Delay between auto-play steps at 1x. */
export const BASE_STEP_MS = 1100;

export interface PlayerState {
  readonly cursor: number;
  readonly length: number;
  readonly playing: boolean;
}

export const clampCursor = (cursor: number, length: number): number =>
  length <= 0 ? 0 : Math.min(Math.max(cursor, 0), length - 1);

export const atEnd = (s: PlayerState): boolean => s.cursor >= s.length - 1;
export const atStart = (s: PlayerState): boolean => s.cursor <= 0;

export function next(s: PlayerState): PlayerState {
  const cursor = clampCursor(s.cursor + 1, s.length);
  // Reaching the last step stops auto-play.
  return { ...s, cursor, playing: s.playing && cursor < s.length - 1 };
}

export function prev(s: PlayerState): PlayerState {
  return { ...s, cursor: clampCursor(s.cursor - 1, s.length), playing: false };
}

export function seek(s: PlayerState, cursor: number): PlayerState {
  return { ...s, cursor: clampCursor(cursor, s.length), playing: false };
}

/** Play from the current step; if already at the end, start over. */
export function play(s: PlayerState): PlayerState {
  if (s.length <= 1) return s;
  return atEnd(s) ? { ...s, cursor: 0, playing: true } : { ...s, playing: true };
}

export const pause = (s: PlayerState): PlayerState => ({ ...s, playing: false });
export const reset = (s: PlayerState): PlayerState => ({ ...s, cursor: 0, playing: false });
export const restart = (s: PlayerState): PlayerState => ({ ...s, cursor: 0, playing: s.length > 1 });

export const stepDelay = (speed: Speed): number => Math.round(BASE_STEP_MS / speed);

/** Animation duration for visual transitions; always shorter than the step delay. */
export const animSeconds = (speed: Speed): number => 0.42 / speed;

/**
 * The step to jump to when the learner clicks a line: the next time any of the
 * line's steps runs after the cursor, wrapping to the first occurrence. Returns
 * null when the line never runs for this input.
 */
export function findOccurrence(
  stepIds: readonly string[],
  events: readonly { stepId: string }[],
  cursor: number,
  direction: "next-wrap" | "nearest" = "next-wrap",
): number | null {
  const hits: number[] = [];
  events.forEach((e, i) => {
    if (stepIds.includes(e.stepId)) hits.push(i);
  });
  if (hits.length === 0) return null;
  if (direction === "nearest") {
    if (hits.includes(cursor)) return cursor;
    return hits.find((i) => i > cursor) ?? hits[hits.length - 1] ?? null;
  }
  return hits.find((i) => i > cursor) ?? hits[0] ?? null;
}
