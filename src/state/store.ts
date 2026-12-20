import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { findProblem, PROBLEMS } from "../algorithms/catalog";
import { TOPICS, topicFor } from "../content/topics";
import type { AnyApproach, AnyProblem } from "../algorithms/types";
import * as P from "../engine/player";
import { TraceLimitError } from "../engine/recorder";
import type { LanguageId, Trace } from "../engine/types";

export type Theme = "dark" | "light";
export type MobileTab = "code" | "visual" | "state";
export type InspectorTab = "variables" | "stack" | "history";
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
}

export type AppState = Prefs & Session & Actions;

const DEFAULT_TOPIC = "binary-search";
const defaultLink = TOPICS[DEFAULT_TOPIC]?.links[0];
const defaultProblem = (defaultLink && findProblem(defaultLink.problemId)) || (PROBLEMS[0] as AnyProblem);
const defaultApproachId = defaultLink?.approachId ?? (defaultProblem.approaches[0] as AnyApproach).id;

export function currentProblem(s: Pick<Prefs, "problemId">): AnyProblem {
  return findProblem(s.problemId) ?? defaultProblem;
}

export function currentApproach(s: Pick<Prefs, "problemId" | "approachId">): AnyApproach {
  const p = currentProblem(s);
  return p.approaches.find((a) => a.id === s.approachId) ?? (p.approaches[0] as AnyApproach);
}

export function currentInput(s: Pick<Prefs, "problemId" | "inputs">): unknown {
  const p = currentProblem(s);
  return s.inputs[p.id] ?? p.defaultInput;
}

/** Build the trace for the current selection. Pure; the one place traces are created. */
export function buildTrace(s: Pick<Prefs, "problemId" | "approachId" | "inputs">): Pick<Session, "trace" | "blocked"> {
  const approach = currentApproach(s);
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

export const useApp = create<AppState>()(
  persist(
    (set, get) => {
      /** Apply a pure player transition and record completion when the last step is reached. */
      const move = (fn: (ps: P.PlayerState) => P.PlayerState) => {
        const s = get();
        const ps = fn({ cursor: s.cursor, length: length(s), playing: s.playing });
        const patch: Partial<AppState> = { cursor: ps.cursor, playing: ps.playing };
        if (ps.length > 1 && ps.cursor === ps.length - 1) {
          const key = `${s.problemId}/${currentApproach(s).id}`;
          if (!s.completed[key]) patch.completed = { ...s.completed, [key]: true };
        }
        set(patch);
      };

      /** Any change to what's being executed starts a fresh simulation at step 0. */
      const rebuild = (prefs: Partial<Prefs>) => {
        const merged = { ...get(), ...prefs };
        set({ ...prefs, ...buildTrace(merged), cursor: 0, playing: false, hoverLine: null });
      };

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

        trace: null,
        blocked: null,
        cursor: 0,
        playing: false,
        hoverLine: null,
        mobileTab: "code",
        notice: null,

        // Switching language keeps the same trace and the same cursor: only the
        // code and the line numbers change. That's the point of language-neutral steps.
        setLang: (lang) => set({ lang, hoverLine: null }),
        setTheme: (theme) => set({ theme }),
        setSpeed: (speed) => set({ speed }),
        selectProblem: (problemId, approachId) => {
          const p = findProblem(problemId) ?? defaultProblem;
          const a = p.approaches.find((x) => x.id === approachId) ?? (p.approaches[0] as AnyApproach);
          rebuild({ problemId: p.id, approachId: a.id });
        },
        selectApproach: (approachId) => {
          const t = topicFor(get().problemId, approachId);
          rebuild({ approachId, ...(t ? { topicId: t.id } : {}) });
        },
        selectTopic: (topicId, view = "learn") => {
          const t = TOPICS[topicId];
          if (!t) return;
          const link = t.links[0];
          const seen = { ...get().lessonsSeen, ...(view === "learn" ? { [topicId]: true as const } : {}) };
          if (link) {
            const p = findProblem(link.problemId) ?? defaultProblem;
            const a = p.approaches.find((x) => x.id === link.approachId) ?? (p.approaches[0] as AnyApproach);
            rebuild({ topicId, view, problemId: p.id, approachId: a.id, lessonsSeen: seen });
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
      }),
      onRehydrateStorage: () => (state) => {
        // Build the first trace once saved preferences are loaded.
        if (state) useApp.setState(buildTrace(state));
      },
    },
  ),
);

// Persist may hydrate synchronously before onRehydrateStorage runs; make sure a trace exists.
if (!useApp.getState().trace && !useApp.getState().blocked) useApp.setState(buildTrace(useApp.getState()));
