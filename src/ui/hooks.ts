import { useEffect, useMemo, useSyncExternalStore } from "react";
import { stepDelay } from "../engine/player";
import type { TraceEvent } from "../engine/types";
import type { AnyApproach } from "../algorithms/types";
import { activeCode, currentApproach, currentInput, currentProblem, displayedCode, useApp } from "../state/store";

/** Everything panels need about the current selection and step. */
export function useCurrent() {
  const problemId = useApp((s) => s.problemId);
  const approachId = useApp((s) => s.approachId);
  const inputs = useApp((s) => s.inputs);
  const lang = useApp((s) => s.lang);
  const trace = useApp((s) => s.trace);
  const cursor = useApp((s) => s.cursor);
  const userCode = useApp((s) => s.userCode);
  const customApproaches = useApp((s) => s.customApproaches);
  const editing = useApp((s) => s.editing);
  const draft = useApp((s) => s.draft);
  const draftRun = useApp((s) => s.draftRun);

  return useMemo(() => {
    const sel = { problemId, approachId, inputs, lang, userCode, customApproaches, editing, draft, draftRun };
    const problem = currentProblem(sel);
    const approach = currentApproach(sel);
    const source = approach.sources[lang];
    const event: TraceEvent | null = trace?.events[cursor] ?? null;
    const line = event ? (source.lineOf[event.stepId] ?? null) : null;
    const range = event ? (source.rangeOf[event.stepId] ?? null) : null;
    const active = activeCode(sel);
    const shownCode = displayedCode(sel);
    const savedCode = displayedCode({ ...sel, editing: false });
    return { problem, approach, source, event, line, range, lang, trace, cursor, input: currentInput(sel), active, shownCode, dirty: editing && draft !== null && draft !== savedCode, isUser: active.kind === "user" };
  }, [problemId, approachId, inputs, lang, trace, cursor, userCode, customApproaches, editing, draft, draftRun]);
}

/** Drives auto-play: one step per tick at the selected speed. */
export function usePlayback() {
  const playing = useApp((s) => s.playing);
  const cursor = useApp((s) => s.cursor);
  const speed = useApp((s) => s.speed);
  const next = useApp((s) => s.next);
  useEffect(() => {
    if (!playing) return;
    const id = window.setTimeout(next, stepDelay(speed));
    return () => window.clearTimeout(id);
  }, [playing, cursor, speed, next]);
}

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export type LayoutMode = "desktop" | "mobile-portrait" | "mobile-landscape";

export function useLayoutMode(): LayoutMode {
  const narrow = useMediaQuery("(max-width: 899px)");
  const shortLandscape = useMediaQuery("(orientation: landscape) and (max-height: 560px)");
  if (shortLandscape) return "mobile-landscape";
  return narrow ? "mobile-portrait" : "desktop";
}

/** Hides a transient notice after a few seconds. */
export function useAutoClear(value: string | null, clear: () => void, ms = 3200) {
  useEffect(() => {
    if (!value) return;
    const id = window.setTimeout(clear, ms);
    return () => window.clearTimeout(id);
  }, [value, clear, ms]);
}

/** Human-readable names for visual element ids used in TraceEvent.focus. */
export function describeFocus(focus: readonly string[]): string[] {
  const out = focus.map((id) => {
    let n = /^node:(.+)$/.exec(id);
    if (n) return "the highlighted node";
    n = /^edge:(.+)$/.exec(id);
    if (n) return "the highlighted link";
    n = /^(item|key):/.exec(id);
    if (n) return "the highlighted item";
    n = /^bucket:[^:]+:(\d+)$/.exec(id);
    if (n) return `bucket ${n[1]}`;
    n = /^struct:(.+)$/.exec(id);
    if (n) return `the ${n[1]}`;
    n = /^(\w+):(top|front|rear)$/.exec(id);
    if (n) return `the ${n[1]}'s ${n[2]}`;
    let m = /^pointer:(.+)$/.exec(id);
    if (m) return `the ${m[1]} pointer`;
    m = /^(\w+)\[(\d+)\]$/.exec(id);
    if (m) return `${m[1]}[${m[2]}]`;
    m = /^range:(.+)$/.exec(id);
    if (m) return "the search space";
    m = /^badge:(.+)$/.exec(id);
    if (m) return `the ${m[1]}`;
    m = /^array:(.+)$/.exec(id);
    if (m) return `the whole ${m[1]} array`;
    return id;
  });
  return [...new Set(out)];
}

export function joinList(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

export interface LineInfo {
  line: number;
  stepIds: readonly string[];
  /** Trace index whose state the explanation describes, or null if the line never runs. */
  eventIndex: number | null;
  relation: "current" | "next" | "last" | "never";
}

/** Which occurrence of a line to describe when hovering it: current, else next run, else last run. */
export function lineInfo(approach: AnyApproach, lang: keyof AnyApproach["sources"], line: number, events: readonly TraceEvent[], cursor: number): LineInfo | null {
  const stepIds = approach.sources[lang].stepsOn[line];
  if (!stepIds) return null;
  const hits = events.map((e, i) => (stepIds.includes(e.stepId) ? i : -1)).filter((i) => i >= 0);
  if (hits.includes(cursor)) return { line, stepIds, eventIndex: cursor, relation: "current" };
  const nextHit = hits.find((i) => i > cursor);
  if (nextHit !== undefined) return { line, stepIds, eventIndex: nextHit, relation: "next" };
  const last = hits[hits.length - 1];
  if (last !== undefined) return { line, stepIds, eventIndex: last, relation: "last" };
  return { line, stepIds, eventIndex: null, relation: "never" };
}
