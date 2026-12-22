/**
 * The recorder that instrumented JavaScript and compiled Java call while they run.
 *
 * Generated code calls (names start with $$ so they can't clash with user names):
 *   $$s(line, vars)        about to run `line`; vars() lists the frame's variables
 *   $$c(cond)              the condition just evaluated on the last step's line
 *   $$enter(fn, line)      a function was called
 *   $$leave()              it finished (records an implicit return if there was no `return`)
 *   $$x()                  an exception is leaving the function (no return step)
 *   $$r(line, value)       `return value` on `line`
 *
 * Every frame remembers its latest vars() closure, so each step can snapshot the
 * CURRENT values of every frame on the call stack, not just the innermost one.
 */
import { MAX_STEPS, type RawFrame, type RawStep, type RValue, StepLimitError } from "./types";

/** [name, getter, declared type ("" = infer)] */
export type VarGetter = readonly [string, () => unknown, string];

interface LiveFrame {
  fn: string;
  line: number;
  vars: (() => readonly VarGetter[]) | null;
  /** Ended with an explicit return (already recorded) or by an exception. */
  done: boolean;
}

export type Snapshotter = (value: unknown, type: string, ids: IdMap) => RValue;
export type TypeOf = (value: unknown, declared: string) => string;

/** Stable identity numbers for objects across the whole run (so nodes keep their ids). */
export class IdMap {
  private map = new WeakMap<object, number>();
  private next = 1;
  of(o: object): number {
    let id = this.map.get(o);
    if (id === undefined) {
      id = this.next++;
      this.map.set(o, id);
    }
    return id;
  }
}

export interface TracerOptions {
  trace: boolean;
  maxSteps: number;
  snapshot: Snapshotter;
  typeOf: TypeOf;
  /** Current length of captured stdout. */
  outLength: () => number;
  maxDepth?: number;
}

export class Tracer {
  readonly steps: RawStep[] = [];
  private frames: LiveFrame[] = [];
  private count = 0;
  readonly ids = new IdMap();
  /** Line currently executing (for runtime error positions). */
  line = 0;
  /** > 0 while the learner's entry function runs (input building isn't recorded). */
  active = 0;

  constructor(private readonly opts: TracerOptions) {}

  /** The functions generated code calls. Bound so they can be passed around freely. */
  api() {
    return {
      $$s: (line: number, vars: () => readonly VarGetter[]) => this.step(line, vars),
      $$c: <T>(cond: T): T => {
        const last = this.steps[this.steps.length - 1];
        if (last && this.opts.trace) (last as { cond?: boolean }).cond = Boolean(cond);
        return cond;
      },
      $$enter: (fn: string, line: number) => this.enter(fn, line),
      $$leave: () => {
        const top = this.frames[this.frames.length - 1];
        if (top && !top.done && top.vars && this.opts.trace && this.active > 0) this.steps.push({ line: top.line, kind: "return", frames: this.snapFrames(), out: this.opts.outLength() });
        this.frames.pop();
      },
      $$x: () => {
        const top = this.frames[this.frames.length - 1];
        if (top) top.done = true;
      },
      $$r: <T>(line: number, value: T): T => {
        this.line = line;
        const top = this.frames[this.frames.length - 1];
        if (top) top.done = true;
        if (this.opts.trace && this.frames.length > 0 && this.active > 0) {
          this.count++;
          if (this.count > this.opts.maxSteps) throw new StepLimitError(this.opts.maxSteps);
          this.steps.push({ line, kind: "return", frames: this.snapFrames(), returned: this.opts.snapshot(value, "", this.ids), out: this.opts.outLength() });
        }
        return value;
      },
    };
  }

  private enter(fn: string, line: number) {
    const max = this.opts.maxDepth ?? 900;
    if (this.frames.length >= max) {
      const err = new Error(`More than ${max} nested calls.`);
      err.name = "StackOverflowError";
      throw err;
    }
    this.frames.push({ fn, line, vars: null, done: false });
  }

  private step(line: number, vars: () => readonly VarGetter[]) {
    this.line = line;
    if (this.active <= 0) return;
    this.count++;
    if (this.count > this.opts.maxSteps) throw new StepLimitError(this.opts.maxSteps);
    const top = this.frames[this.frames.length - 1];
    if (!top) return; // top-level code isn't traced
    top.vars = vars;
    top.line = line;
    if (!this.opts.trace) return;
    this.steps.push({ line, kind: "line", frames: this.snapFrames(), out: this.opts.outLength() });
  }

  private snapFrames(): RawFrame[] {
    return this.frames.map((f) => {
      const vars: { name: string; value: RValue; type: string }[] = [];
      for (const [name, get, declared] of f.vars?.() ?? []) {
        let v: unknown;
        try {
          v = get();
        } catch {
          continue; // not initialised yet (temporal dead zone)
        }
        if (v === undefined && declared === "") continue;
        vars.push({ name, value: this.opts.snapshot(v, declared, this.ids), type: this.opts.typeOf(v, declared) });
      }
      return { fn: f.fn, line: f.line, vars };
    });
  }

  get stepCount() {
    return this.count;
  }
}

export const DEFAULT_MAX_STEPS = MAX_STEPS;
