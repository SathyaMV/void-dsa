import { describe, expect, it } from "vitest";
import { parseSource } from "../../src/engine/source";
import { diffVars, Recorder, MAX_EVENTS, TraceLimitError } from "../../src/engine/recorder";
import * as P from "../../src/engine/player";

describe("parseSource", () => {
  it("strips markers and maps steps to lines", () => {
    const s = parseSource("function f() { // @step enter\n  let x = 1; // @step a b\n  return x;\n}\n");
    expect(s.code).toBe("function f() {\n  let x = 1;\n  return x;\n}");
    expect(s.lineOf).toEqual({ enter: 1, a: 2, b: 2 });
    expect(s.stepsOn[2]).toEqual(["a", "b"]);
  });
  it("supports python comments and CRLF", () => {
    const s = parseSource("x = 1  # @step init\r\ny = 2\r\n");
    expect(s.code).toBe("x = 1\ny = 2");
    expect(s.lineOf.init).toBe(1);
  });
  it("supports multi-line steps with @step+", () => {
    const s = parseSource("int t = a; // @step swap\na = b; // @step+ swap\nb = t; // @step+ swap\nreturn; // @step done");
    expect(s.lineOf.swap).toBe(1);
    expect(s.rangeOf.swap).toEqual([1, 3]);
    expect(s.stepsOn[2]).toEqual(["swap"]);
    expect(s.startsOn[2]).toBeUndefined();
    expect(s.startsOn[4]).toEqual(["done"]);
  });
  it("rejects a continuation without a start", () => {
    expect(() => parseSource("x // @step+ nope")).toThrow(/no starting/);
  });
  it("rejects a step marked twice", () => {
    expect(() => parseSource("a // @step x\nb // @step x")).toThrow(/more than one line/);
  });
});

describe("diffVars", () => {
  it("reports created, changed and removed variables", () => {
    const d = diffVars({ a: { value: 1, kind: "int" }, gone: { value: 3, kind: "int" } }, { a: { value: 2, kind: "int" }, b: { value: 0, kind: "int" } });
    expect(d).toEqual([
      { name: "a", from: 1, to: 2 },
      { name: "b", from: undefined, to: 0 },
      { name: "gone", from: 3, to: undefined },
    ]);
  });
  it("compares arrays by value", () => {
    expect(diffVars({ a: { value: [1, 2], kind: "int[]" } }, { a: { value: [1, 2], kind: "int[]" } })).toEqual([]);
  });
});

describe("Recorder", () => {
  const viz = { structures: [], badges: [], stats: [] };
  it("snapshots are immutable and isolated from later mutation", () => {
    const r = new Recorder();
    const arr = [1, 2];
    r.call("f", { arr });
    r.step("s1", { vars: { arr: { value: arr, kind: "int[]" } }, viz });
    arr.push(3);
    r.step("s2", { vars: { arr: { value: arr, kind: "int[]" } }, viz });
    const t = r.finish(0);
    expect(t.events[0]!.vars.arr!.value).toEqual([1, 2]);
    expect(t.events[1]!.changed).toEqual([{ name: "arr", from: [1, 2], to: [1, 2, 3] }]);
    expect(Object.isFrozen(t.events[0]!.vars)).toBe(true);
    expect(t.events[0]!.callStack[0]!.fn).toBe("f");
  });
  it("diffs variables within the same call frame", () => {
    const r = new Recorder();
    r.call("outer", {});
    r.step("a", { vars: { n: { value: 2, kind: "int" } }, viz });
    r.call("inner", {});
    r.step("b", { vars: { n: { value: 1, kind: "int" } }, viz });
    r.ret();
    r.step("c", { vars: { n: { value: 2, kind: "int" }, x: { value: 5, kind: "int" } }, viz });
    const t = r.finish(null);
    expect(t.events[1]!.changed).toEqual([{ name: "n", from: undefined, to: 1 }]);
    expect(t.events[2]!.changed).toEqual([{ name: "x", from: undefined, to: 5 }]);
  });
  it("throws past the step limit", () => {
    const r = new Recorder();
    expect(() => {
      for (let i = 0; i <= MAX_EVENTS; i++) r.step("x", { vars: {}, viz });
    }).toThrow(TraceLimitError);
  });
});

describe("player", () => {
  const s = (cursor: number, playing = false) => ({ cursor, length: 5, playing });
  it("next stops at the end and ends playback", () => {
    expect(P.next(s(3, true))).toEqual(s(4, false));
    expect(P.next(s(4))).toEqual(s(4));
    expect(P.next(s(1, true)).playing).toBe(true);
  });
  it("prev, seek and reset pause", () => {
    expect(P.prev(s(2, true))).toEqual(s(1, false));
    expect(P.prev(s(0))).toEqual(s(0));
    expect(P.seek(s(0, true), 99)).toEqual(s(4, false));
    expect(P.reset(s(3, true))).toEqual(s(0, false));
  });
  it("play at the end starts over; restart plays from 0", () => {
    expect(P.play(s(4))).toEqual(s(0, true));
    expect(P.play(s(2))).toEqual(s(2, true));
    expect(P.restart(s(3))).toEqual(s(0, true));
  });
  it("speed scales delays", () => {
    expect(P.stepDelay(2)).toBe(P.BASE_STEP_MS / 2);
    expect(P.animSeconds(0.5)).toBeGreaterThan(P.animSeconds(1));
  });
  it("findOccurrence jumps to the next run of a line, wrapping", () => {
    const ev = ["a", "b", "c", "b", "d"].map((stepId) => ({ stepId }));
    expect(P.findOccurrence(["b"], ev, 0)).toBe(1);
    expect(P.findOccurrence(["b"], ev, 1)).toBe(3);
    expect(P.findOccurrence(["b"], ev, 3)).toBe(1);
    expect(P.findOccurrence(["zzz"], ev, 0)).toBeNull();
    expect(P.findOccurrence(["b"], ev, 3, "nearest")).toBe(3);
    expect(P.findOccurrence(["b"], ev, 4, "nearest")).toBe(3);
  });
});
