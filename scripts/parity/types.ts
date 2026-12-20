import type { Trace } from "../../src/engine/types";

/**
 * How to run one approach's real source files.
 *  - js.call receives the names exported from the evaluated .js file.
 *  - py.call is a Python expression over `mod` (the loaded module) and `inp` (the case as a dict).
 *  - java.call is a Java expression over `in` (the case as Map<String,Object>), using the J helpers.
 */
export interface ParityTarget<I = unknown> {
  name: string;
  dir: string;
  files: { javascript: string; python: string; java: string };
  cases: I[];
  trace: (input: I) => Trace;
  js: { exports: string[]; call: (m: Record<string, any>, input: I) => unknown };
  py: { call: string; prelude?: string };
  java: { call: string; helpers?: string; imports?: string };
  /** Compare the executed Python line sequence with the trace (default true). */
  pySteps?: boolean;
}
