import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { findProblem, PROBLEMS } from "../algorithms/catalog";
import { TOPICS, topicFor } from "../content/topics";
import type { AnyApproach, AnyProblem } from "../algorithms/types";
import * as P from "../engine/player";
import { TraceLimitError } from "../engine/recorder";
import type { LanguageId, Trace } from "../engine/types";
import { entryKey, ENTRIES, REFERENCE, sameResult } from "../runtime/entries";
import type { RunError } from "../runtime/types";
import { toTrace } from "../runtime/toTrace";
import { userApproach } from "../runtime/userApproach";
import { seeded } from "../algorithms/kit";

export type Theme = "dark" | "light";
export type MobileTab = "code" | "visual" | "state";
export type InspectorTab = "variables" | "stack" | "history" | "output";
export type View = "learn" | "visualize";

interface Prefs {
  lang: LanguageId;
  theme: Theme;
  speed: P.Speed;
  problemId: string;
  approachId: string;
  /** Last input per problem, so custom inputs survive restarts. */
  inputs: Record<string, unknown>;
  splitRatio: number;
  inspectorOpen: boolean;
  explainOpen: boolean;
  landscapeSplit: boolean;
  inspectorTab: InspectorTab;
  /** "problem/approach" -> learner reached the final step at least once. */
  completed: Record<string, true>;
  /** Topic ids whose lesson has been opened. */
  lessonsSeen: Record<string, true>;
  topicId: string;
  view: View;
  /** Saved edits: "problemId/approachId/lang" -> code. The visualizer runs these instead of the original. */
  userCode: Record<string, string>;
  /** Approaches the learner created, per problem id. */
  customApproaches: Record<string, CustomApproach[]>;
}

export interface CustomApproach {
  /** "my-…" */
  id: string;
  label: string;
  /** Built-in approach it started from (for input handling and the starting code). */
  baseId: string;
  code: Partial<Record<LanguageId, string>>;
}

export interface TestCase {
  input: unknown;
  expected: unknown;
  got?: unknown;
  ok: boolean;
  error?: RunError;
}

export interface TestState {
  status: "running" | "done";
  cases: TestCase[];
  /** Code + language the results belong to (they're stale once either changes). */
  key: string;
}

export interface RunInfo {
  stdout: string;
  outAt: readonly number[];
  warnings: readonly { line: number; message: string }[];
  ms: number;
}

interface Session {
  trace: Trace | null;
  /** Why there's no trace (failed precondition or step limit). */
  blocked: string | null;
  cursor: number;
  playing: boolean;
  hoverLine: number | null;
  mobileTab: MobileTab;
  notice: string | null;
  /** The code editor is in edit mode. */
  editing: boolean;
  /** Editor text while editing (null when not editing). */
  draft: string | null;
  /** The trace on screen comes from running the unsaved draft. */
  draftRun: boolean;
  /** User code is running in a worker. */
  running: boolean;
  /** Compile or runtime error from the last run of user code. */
  runError: RunError | null;
  runInfo: RunInfo | null;
  tests: TestState | null;
  /** The user code the current trace came from. */
  ranCode: string | null;
}

interface Actions {
  setLang(lang: LanguageId): void;
  setTheme(theme: Theme): void;
  setSpeed(speed: P.Speed): void;
  selectProblem(problemId: string, approachId?: string): void;
  selectTopic(topicId: string, view?: View): void;
  setView(view: View): void;
  selectApproach(approachId: string): void;
  setInput(input: unknown): void;
  next(): void;
  prev(): void;
  play(): void;
  pause(): void;
  reset(): void;
  restart(): void;
  seek(index: number): void;
  runToLine(line: number): void;
  setHoverLine(line: number | null): void;
  setNotice(msg: string | null): void;
  setUi(patch: Partial<Pick<Prefs, "splitRatio" | "inspectorOpen" | "explainOpen" | "landscapeSplit" | "inspectorTab">>): void;
  setMobileTab(tab: MobileTab): void;
  startEdit(): void;
  setDraft(code: string): void;
  runDraft(): void;
  saveDraft(): void;
  cancelEdit(): void;
  resetToOriginal(): void;
  saveAsNew(label: string): void;
  renameCustom(id: string, label: string): void;
  deleteCustom(id: string): void;
  runTests(): Promise<void>;
  rerun(): void;
}

export type AppState = Prefs & Session & Actions;

type Sel = Pick<Prefs, "problemId" | "approachId" | "inputs" | "lang" | "userCode" | "customApproaches"> & Partial<Pick<Session, "editing" | "draft" | "draftRun">>;

const DEFAULT_TOPIC = "binary-search";
const defaultLink = TOPICS[DEFAULT_TOPIC]?.links[0];
const defaultProblem = (defaultLink && findProblem(defaultLink.problemId)) || (PROBLEMS[0] as AnyProblem);
const defaultApproachId = defaultLink?.approachId ?? (defaultProblem.approaches[0] as AnyApproach).id;

export function currentProblem(s: Pick<Prefs, "problemId">): AnyProblem {
  return findProblem(s.problemId) ?? defaultProblem;
}

/** The built-in approach (for a custom approach: the one it started from). */
export function baseApproach(s: Pick<Prefs, "problemId" | "approachId"> & Partial<Pick<Prefs, "customApproaches">>): AnyApproach {
  const p = currentProblem(s);
  const custom = s.customApproaches?.[p.id]?.find((c) => c.id === s.approachId);
  const id = custom ? custom.baseId : s.approachId;
  return p.approaches.find((a) => a.id === id) ?? (p.approaches[0] as AnyApproach);
}

export const codeKey = (problemId: string, approachId: string, lang: LanguageId) => `${problemId}/${approachId}/${lang}`;

export type ActiveCode = { kind: "builtin" } | { kind: "user"; code: string; origin: "saved" | "custom" | "draft" };

/** Which code the visualizer runs for the current selection and language. */
export function activeCode(s: Sel, lang: LanguageId = s.lang): ActiveCode {
  if (s.editing && s.draftRun && s.draft !== null && s.draft !== undefined && lang === s.lang) return { kind: "user", code: s.draft, origin: "draft" };
  const p = currentProblem(s);
  const custom = s.customApproaches?.[p.id]?.find((c) => c.id === s.approachId);
  if (custom) return { kind: "user", code: custom.code[lang] ?? baseApproach(s).sources[lang].code, origin: "custom" };
  const saved = s.userCode?.[codeKey(p.id, s.approachId, lang)];
  if (saved !== undefined) return { kind: "user", code: saved, origin: "saved" };
  return { kind: "builtin" };
}

/** The code shown in the editor (the draft while editing). */
export function displayedCode(s: Sel): string {
  if (s.editing && s.draft !== null && s.draft !== undefined) return s.draft;
  const a = activeCode(s);
  return a.kind === "user" ? a.code : baseApproach(s).sources[s.lang].code;
}

const userCache = new Map<string, AnyApproach>();
export function currentApproach(s: Pick<Prefs, "problemId" | "approachId"> & Partial<Sel>): AnyApproach {
  const base = baseApproach(s);
  if (!s.lang || !s.userCode) return base;
  const a = activeCode(s as Sel);
  if (a.kind === "builtin") return base;
  const p = currentProblem(s);
  const custom = s.customApproaches?.[p.id]?.find((c) => c.id === s.approachId);
  const key = `${custom?.id ?? base.id}|${custom?.label ?? ""}|${s.lang}|${a.code}`;
  let ua = userCache.get(key);
  if (!ua) {
    ua = userApproach({
      id: custom?.id ?? base.id,
      label: custom?.label ?? base.label,
      summary: custom ? `Your own approach, started from ${base.label}.` : base.summary,
      code: a.code,
      lang: s.lang,
      base: custom ? null : base,
    });
    if (userCache.size > 30) userCache.clear();
    userCache.set(key, ua);
  }
  return ua;
}

/** Built-in approaches plus the learner's own, for the selector. */
export function approachesFor(problemId: string, custom: Record<string, CustomApproach[]>): { id: string; label: string; custom: boolean }[] {
  const p = findProblem(problemId) ?? defaultProblem;
  return [...p.approaches.map((a) => ({ id: a.id, label: a.label, custom: false })), ...(custom[p.id] ?? []).map((c) => ({ id: c.id, label: c.label, custom: true }))];
}

export function currentInput(s: Pick<Prefs, "problemId" | "inputs">): unknown {
  const p = currentProblem(s);
  return s.inputs[p.id] ?? p.defaultInput;
}

/** Build the trace for the current selection. Pure; the one place traces are created. */
export function buildTrace(s: Pick<Prefs, "problemId" | "approachId" | "inputs"> & Partial<Pick<Prefs, "customApproaches">>): Pick<Session, "trace" | "blocked"> {
  const approach = baseApproach(s);
  const input = currentInput(s);
  const problem = currentProblem(s);
  // A stored input from an older version may no longer parse; fall back to the default.
  const reparsed = problem.input.parse(problem.input.toRaw(input));
  const safeInput = reparsed.ok ? reparsed.input : problem.defaultInput;
  const pre = approach.precondition?.(safeInput) ?? null;
  if (pre) return { trace: null, blocked: pre };
  try {
    return { trace: approach.run(safeInput), blocked: null };
  } catch (err) {
    if (err instanceof TraceLimitError) return { trace: null, blocked: err.message };
    throw err;
  }
}

const length = (s: Session) => s.trace?.events.length ?? 0;

/** Input that parses under the current schema (falls back to the default). */
function safeInput(s: Pick<Prefs, "problemId" | "inputs">): unknown {
  const problem = currentProblem(s);
  const input = currentInput(s);
  const reparsed = problem.input.parse(problem.input.toRaw(input));
  return reparsed.ok ? reparsed.input : problem.defaultInput;
}

let runToken = 0;

export const useApp = create<AppState>()(
  persist(
    (set, get) => {
      /** Apply a pure player transition and record completion when the last step is reached. */
      const move = (fn: (ps: P.PlayerState) => P.PlayerState) => {
        const s = get();
        const ps = fn({ cursor: s.cursor, length: length(s), playing: s.playing });
        const patch: Partial<AppState> = { cursor: ps.cursor, playing: ps.playing };
        if (ps.length > 1 && ps.cursor === ps.length - 1 && activeCode(s).kind === "builtin") {
          const key = `${s.problemId}/${s.approachId}`;
          if (!s.completed[key]) patch.completed = { ...s.completed, [key]: true };
        }
        set(patch);
      };

      /** Runs the learner's code in a worker and installs the resulting trace. */
      const startRun = (merged: AppState, code: string) => {
        const token = ++runToken;
        const base = baseApproach(merged);
        const lang = merged.lang;
        import("../runtime/client")
          .then(({ runUserCode }) => runUserCode({ lang, code, entryId: entryKey(merged.problemId, base.id), input: safeInput(merged) }))
          .then((res) => {
            if (token !== runToken) return;
            const trace = res.steps.length ? toTrace(res, code, lang) : null;
            const warnings = (res as { warnings?: RunInfo["warnings"] }).warnings ?? [];
            set({
              trace,
              running: false,
              runError: res.error ?? null,
              runInfo: { stdout: res.stdout, outAt: trace?.outAt ?? [], warnings, ms: res.ms },
              ranCode: code,
              // After an error, open on the line where it happened.
              cursor: trace && res.error ? trace.events.length - 1 : 0,
            });
          })
          .catch((err: unknown) => {
            if (token !== runToken) return;
            set({ running: false, runError: { kind: "internal", name: "Runner error", message: String(err) } });
          });
      };

      /** Any change to what's being executed starts a fresh simulation at step 0. */
      const rebuild = (prefs: Partial<AppState>) => {
        const merged = { ...get(), ...prefs } as AppState;
        const active = activeCode(merged);
        const common = { cursor: 0, playing: false, hoverLine: null, tests: null };
        if (active.kind === "builtin") {
          runToken++;
          set({ ...prefs, ...buildTrace(merged), ...common, running: false, runError: null, runInfo: null, ranCode: null });
          return;
        }
        const pre = baseApproach(merged).precondition?.(safeInput(merged)) ?? null;
        if (pre) {
          runToken++;
          set({ ...prefs, ...common, trace: null, blocked: pre, running: false, runError: null, runInfo: null });
          return;
        }
        set({ ...prefs, ...common, trace: null, blocked: null, running: true, runError: null });
        startRun(merged, active.code);
      };

      const exitEdit = { editing: false, draft: null, draftRun: false } as const;

      return {
        lang: "javascript",
        theme: "dark",
        speed: 1,
        problemId: defaultProblem.id,
        approachId: defaultApproachId,
        inputs: {},
        splitRatio: 0.5,
        inspectorOpen: true,
        explainOpen: true,
        landscapeSplit: true,
        inspectorTab: "variables",
        completed: {},
        lessonsSeen: {},
        topicId: DEFAULT_TOPIC,
        view: "learn",
        userCode: {},
        customApproaches: {},

        trace: null,
        blocked: null,
        cursor: 0,
        playing: false,
        hoverLine: null,
        mobileTab: "code",
        notice: null,
        editing: false,
        draft: null,
        draftRun: false,
        running: false,
        runError: null,
        runInfo: null,
        tests: null,
        ranCode: null,

        // Switching language keeps the same trace and the same cursor: only the
        // code and the line numbers change. That's the point of language-neutral steps.
        setLang: (lang) => {
          const s = get();
          const leaving = s.editing ? exitEdit : {};
          // Built-in → built-in keeps the cursor (same steps, other code); anything with user code reruns.
          if (activeCode({ ...s, ...leaving }).kind === "builtin" && activeCode({ ...s, ...leaving, lang }).kind === "builtin") set({ lang, hoverLine: null, ...leaving, tests: null });
          else rebuild({ lang, ...leaving });
        },
        setTheme: (theme) => set({ theme }),
        setSpeed: (speed) => set({ speed }),
        selectProblem: (problemId, approachId) => {
          const p = findProblem(problemId) ?? defaultProblem;
          const a = p.approaches.find((x) => x.id === approachId) ?? (p.approaches[0] as AnyApproach);
          rebuild({ problemId: p.id, approachId: a.id, ...exitEdit });
        },
        selectApproach: (approachId) => {
          const s = get();
          const custom = s.customApproaches[s.problemId]?.find((c) => c.id === approachId);
          const t = topicFor(s.problemId, custom ? custom.baseId : approachId);
          rebuild({ approachId, ...(t ? { topicId: t.id } : {}), ...exitEdit });
        },
        selectTopic: (topicId, view = "learn") => {
          const t = TOPICS[topicId];
          if (!t) return;
          const link = t.links[0];
          const seen = { ...get().lessonsSeen, ...(view === "learn" ? { [topicId]: true as const } : {}) };
          if (link) {
            const p = findProblem(link.problemId) ?? defaultProblem;
            const a = p.approaches.find((x) => x.id === link.approachId) ?? (p.approaches[0] as AnyApproach);
            rebuild({ topicId, view, problemId: p.id, approachId: a.id, lessonsSeen: seen, ...exitEdit });
          } else set({ topicId, view, lessonsSeen: seen });
        },
        setView: (view) => set({ view, playing: false, ...(view === "learn" ? { lessonsSeen: { ...get().lessonsSeen, [get().topicId]: true } } : {}) }),
        setInput: (input) => rebuild({ inputs: { ...get().inputs, [get().problemId]: input } }),

        next: () => move(P.next),
        prev: () => move(P.prev),
        play: () => move(P.play),
        pause: () => move(P.pause),
        reset: () => move(P.reset),
        restart: () => move(P.restart),
        seek: (index) => move((ps) => P.seek(ps, index)),
        runToLine: (line) => {
          const s = get();
          if (!s.trace) return;
          const steps = currentApproach(s).sources[s.lang].stepsOn[line];
          if (!steps) return;
          const target = P.findOccurrence(steps, s.trace.events, s.cursor);
          if (target === null) set({ notice: `Line ${line} doesn't run for this input.` });
          else move((ps) => P.seek(ps, target));
        },
        setHoverLine: (hoverLine) => set({ hoverLine }),
        setNotice: (notice) => set({ notice }),
        setUi: (patch) => set(patch),
        setMobileTab: (mobileTab) => set({ mobileTab }),

        startEdit: () => {
          const s = get();
          set({ editing: true, draft: displayedCode(s), draftRun: false, playing: false, hoverLine: null });
          if (s.lang === "python") import("../runtime/client").then((c) => c.warmUpPython());
        },
        setDraft: (draft) => set({ draft }),
        runDraft: () => {
          const s = get();
          if (!s.editing || s.draft === null) return;
          rebuild({ draftRun: true });
        },
        saveDraft: () => {
          const s = get();
          if (s.draft === null) return;
          const p = currentProblem(s);
          const custom = s.customApproaches[p.id]?.find((c) => c.id === s.approachId);
          if (custom) {
            const list = (s.customApproaches[p.id] ?? []).map((c) => (c.id === custom.id ? { ...c, code: { ...c.code, [s.lang]: s.draft! } } : c));
            rebuild({ customApproaches: { ...s.customApproaches, [p.id]: list }, ...exitEdit });
          } else {
            const key = codeKey(p.id, s.approachId, s.lang);
            const userCode = { ...s.userCode };
            if (s.draft.trim() === baseApproach(s).sources[s.lang].code.trim()) delete userCode[key];
            else userCode[key] = s.draft;
            rebuild({ userCode, ...exitEdit });
          }
          set({ notice: "Saved. The visualizer now runs your code." });
        },
        cancelEdit: () => {
          const s = get();
          if (s.draftRun) rebuild(exitEdit);
          else set({ ...exitEdit });
        },
        resetToOriginal: () => {
          const s = get();
          const p = currentProblem(s);
          const custom = s.customApproaches[p.id]?.find((c) => c.id === s.approachId);
          if (custom) {
            const code = { ...custom.code };
            delete code[s.lang];
            const list = (s.customApproaches[p.id] ?? []).map((c) => (c.id === custom.id ? { ...c, code } : c));
            rebuild({ customApproaches: { ...s.customApproaches, [p.id]: list }, ...exitEdit });
          } else {
            const userCode = { ...s.userCode };
            delete userCode[codeKey(p.id, s.approachId, s.lang)];
            rebuild({ userCode, ...exitEdit });
          }
          set({ notice: "Back to the original code." });
        },
        saveAsNew: (label) => {
          const s = get();
          const p = currentProblem(s);
          const base = baseApproach(s);
          const code = s.editing && s.draft !== null ? s.draft : displayedCode(s);
          const id = `my-${Date.now().toString(36)}`;
          const list = [...(s.customApproaches[p.id] ?? []), { id, label: label.trim() || "My approach", baseId: base.id, code: { [s.lang]: code } }];
          rebuild({ customApproaches: { ...s.customApproaches, [p.id]: list }, approachId: id, ...exitEdit });
          set({ notice: `Saved as "${label.trim() || "My approach"}". Find it in the Approach menu.` });
        },
        renameCustom: (id, label) => {
          const s = get();
          const p = currentProblem(s);
          const list = (s.customApproaches[p.id] ?? []).map((c) => (c.id === id ? { ...c, label: label.trim() || c.label } : c));
          set({ customApproaches: { ...s.customApproaches, [p.id]: list } });
        },
        deleteCustom: (id) => {
          const s = get();
          const p = currentProblem(s);
          const custom = s.customApproaches[p.id]?.find((c) => c.id === id);
          const list = (s.customApproaches[p.id] ?? []).filter((c) => c.id !== id);
          rebuild({ customApproaches: { ...s.customApproaches, [p.id]: list }, approachId: custom?.baseId ?? (p.approaches[0] as AnyApproach).id, ...exitEdit });
        },
        rerun: () => rebuild({}),
        runTests: async () => {
          const s = get();
          const p = currentProblem(s);
          const base = baseApproach(s);
          const active = activeCode(s);
          const code = s.editing && s.draft !== null ? s.draft : active.kind === "user" ? active.code : base.sources[s.lang].code;
          const key = `${s.lang}|${code}`;
          // The default input, the current input, then reproducible random inputs.
          const rand = seeded(97);
          const [lo, hi] = p.input.sizeRange;
          const raw: unknown[] = [p.defaultInput, safeInput(s)];
          for (let k = 0; k < 10; k++) raw.push(p.input.random(lo + Math.floor(rand() * (hi - lo + 1)), rand));
          const seen = new Set<string>();
          const inputs = raw
            .map((i) => (base.precondition?.(i) && base.fix ? base.fix.apply(i) : i))
            .filter((i) => !base.precondition?.(i))
            .filter((i) => {
              const k = JSON.stringify(i);
              if (seen.has(k)) return false;
              seen.add(k);
              return true;
            });
          const refId = REFERENCE[p.id] ?? base.id;
          const ref = p.approaches.find((a) => a.id === refId) ?? base;
          const expected = inputs.map((i) => {
            try {
              return ref.run(i).result;
            } catch {
              return undefined;
            }
          });
          set({ tests: { status: "running", cases: [], key } });
          const { runBatch } = await import("../runtime/client");
          const entryId = entryKey(p.id, base.id);
          const results = await runBatch({ lang: s.lang, code, entryId, inputs });
          if (get().tests?.key !== key) return;
          const unordered = ENTRIES[entryId]?.unordered;
          set({
            tests: {
              status: "done",
              key,
              cases: inputs.map((input, i) => {
                const r = results[i]!;
                const ok = r.ok && sameResult(r.result, expected[i], unordered);
                return { input, expected: expected[i], ...(r.ok ? { got: r.result } : {}), ok, ...(r.error ? { error: r.error } : {}) };
              }),
            },
          });
        },
      };
    },
    {
      name: "void-dsa",
      version: 2,
      // v1 had no topics; keep the user's language/theme/speed and start fresh otherwise.
      migrate: (old) => {
        const o = (old ?? {}) as Partial<Prefs>;
        return { lang: o.lang ?? "javascript", theme: o.theme ?? "dark", speed: o.speed ?? 1 } as Prefs;
      },
      storage: createJSONStorage(() => localStorage),
      partialize: (s): Prefs => ({
        lang: s.lang,
        theme: s.theme,
        speed: s.speed,
        problemId: s.problemId,
        approachId: s.approachId,
        inputs: s.inputs,
        splitRatio: s.splitRatio,
        inspectorOpen: s.inspectorOpen,
        explainOpen: s.explainOpen,
        landscapeSplit: s.landscapeSplit,
        inspectorTab: s.inspectorTab,
        completed: s.completed,
        lessonsSeen: s.lessonsSeen,
        topicId: s.topicId,
        view: s.view,
        userCode: s.userCode,
        customApproaches: s.customApproaches,
      }),
      onRehydrateStorage: () => (state) => {
        // Build the first trace once saved preferences are loaded.
        if (state) {
          if (activeCode(state).kind === "builtin") useApp.setState(buildTrace(state));
          else queueMicrotask(() => useApp.getState().rerun());
        }
      },
    },
  ),
);

// Persist may hydrate synchronously before onRehydrateStorage runs; make sure a trace exists.
{
  const s = useApp.getState();
  if (!s.trace && !s.blocked && !s.running) {
    if (activeCode(s).kind === "builtin") useApp.setState(buildTrace(s));
    else queueMicrotask(() => useApp.getState().rerun());
  }
}
