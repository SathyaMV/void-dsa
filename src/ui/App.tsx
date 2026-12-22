import { useCallback, useEffect, useRef, useState } from "react";
import { useApp, type MobileTab } from "../state/store";
import { Controls } from "./controls/Controls";
import { CodePanel } from "./editor/CodePanel";
import { TestsCard } from "./editor/TestsCard";
import { ExplanationPanel } from "./explain/ExplanationPanel";
import { useAutoClear, useCurrent, useLayoutMode, usePlayback } from "./hooks";
import { InputEditor } from "./input/InputEditor";
import { Inspector } from "./inspector/Inspector";
import { Selectors, TopBar, TopicDrawer } from "./layout/Chrome";
import { ComplexityCard } from "./layout/ComplexityCard";
import { CompareCard } from "./learn/Compare";
import { LearnPanel } from "./learn/LearnPanel";
import { VizPanel } from "./layout/VizPanel";

export function App() {
  usePlayback();
  useKeyboardShortcuts();
  const theme = useApp((s) => s.theme);
  const mode = useLayoutMode();
  const landscapeSplit = useApp((s) => s.landscapeSplit);
  const view = useApp((s) => s.view);
  const [menu, setMenu] = useState(false);
  useBackButton(menu, () => setMenu(false));
  const notice = useApp((s) => s.notice);
  const setNotice = useApp((s) => s.setNotice);
  useAutoClear(notice, useCallback(() => setNotice(null), [setNotice]));

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#0f1218" : "#f6f7f9");
  }, [theme]);

  return (
    <div className={`app app--${mode}`}>
      <TopBar onMenu={() => setMenu(true)} showSplitToggle={mode === "mobile-landscape"} compact={mode === "mobile-portrait"} />
      {view === "learn" ? (
        <main className="learn">
          <LearnPanel />
        </main>
      ) : mode === "desktop" ? (
        <DesktopLayout />
      ) : mode === "mobile-landscape" && landscapeSplit ? (
        <LandscapeSplit />
      ) : (
        <MobileLayout />
      )}
      <TopicDrawer open={menu} onClose={() => setMenu(false)} />
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </div>
  );
}

function Intro() {
  const { approach, problem } = useCurrent();
  return (
    <div className="panel__intro">
      <span className="panel__problem">{problem.title}</span>
      <h1>{approach.label}</h1>
      <p className="muted">{approach.summary}</p>
    </div>
  );
}

function VizSide() {
  const { problem } = useCurrent();
  return (
    <>
      <Intro />
      <VizPanel />
      <ExplanationPanel />
      <details className="card" open>
        <summary>Input</summary>
        <InputEditor />
      </details>
      <details className="card" data-testid="tests-card">
        <summary>Check your code</summary>
        <TestsCard />
      </details>
      <details className="card">
        <summary>Complexity</summary>
        <ComplexityCard />
      </details>
      {problem.approaches.length > 1 && (
        <details className="card">
          <summary>Compare approaches</summary>
          <CompareCard />
        </details>
      )}
    </>
  );
}

function DesktopLayout() {
  const ratio = useApp((s) => s.splitRatio);
  const setUi = useApp((s) => s.setUi);
  const main = useRef<HTMLElement>(null);

  const onSplitDown = (e: React.PointerEvent) => {
    e.preventDefault();
    const el = main.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const move = (ev: PointerEvent) => setUi({ splitRatio: Math.min(0.7, Math.max(0.3, (ev.clientX - rect.left) / rect.width)) });
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  return (
    <main className="desktop" ref={main} style={{ gridTemplateColumns: `${ratio}fr 6px ${1 - ratio}fr` }}>
      <section className="panel panel--code" aria-label="Code">
        <div className="panel__toolbar">
          <Selectors />
        </div>
        <CodePanel />
        <Controls />
        <Inspector />
      </section>
      <div
        className="splitter"
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize panels"
        onPointerDown={onSplitDown}
        onDoubleClick={() => setUi({ splitRatio: 0.5 })}
      />
      <section className="panel panel--viz" aria-label="Visualization">
        <div className="panel__scroll">
          <VizSide />
        </div>
      </section>
    </main>
  );
}

const MOBILE_TABS: { id: MobileTab; label: string }[] = [
  { id: "code", label: "Code" },
  { id: "visual", label: "Visual" },
  { id: "state", label: "State" },
];

function MobileLayout() {
  const tab = useApp((s) => s.mobileTab);
  const setTab = useApp((s) => s.setMobileTab);
  const { problem } = useCurrent();
  return (
    <main className="mobile">
      <div className="mobile__selectors">
        <Selectors />
      </div>
      <div className="mobile__tabs" role="tablist">
        {MOBILE_TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={`mtab ${tab === t.id ? "is-on" : ""}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="mobile__content">
        {tab === "code" && <CodePanel touch />}
        {tab === "visual" && (
          <div className="mobile__scroll">
            <Intro />
            <VizPanel />
            <details className="card">
              <summary>Input</summary>
              <InputEditor />
            </details>
            <details className="card">
              <summary>Check your code</summary>
              <TestsCard />
            </details>
            <details className="card">
              <summary>Complexity</summary>
              <ComplexityCard />
            </details>
            {problem.approaches.length > 1 && (
              <details className="card">
                <summary>Compare approaches</summary>
                <CompareCard />
              </details>
            )}
          </div>
        )}
        {tab === "state" && (
          <div className="mobile__scroll">
            <Inspector embedded />
          </div>
        )}
      </div>
      <div className="mobile__dock">
        <ExplanationPanel collapsible />
        <Controls compact />
      </div>
    </main>
  );
}

function LandscapeSplit() {
  return (
    <main className="landscape">
      <section className="landscape__code">
        <Selectors />
        <CodePanel touch />
      </section>
      <section className="landscape__viz">
        <VizPanel />
        <ExplanationPanel collapsible />
      </section>
      <div className="landscape__dock">
        <Controls compact />
      </div>
    </main>
  );
}

/**
 * Android back button (Capacitor) and browser back: close the drawer, then leave
 * the Visualize view, then fall back to the platform default (minimise the app).
 */
function useBackButton(menuOpen: boolean, closeMenu: () => void) {
  const state = useRef({ menuOpen, closeMenu });
  state.current = { menuOpen, closeMenu };
  useEffect(() => {
    let remove: (() => void) | undefined;
    let cancelled = false;
    import("../platform/native").then(({ onBackButton }) => {
      if (cancelled) return;
      remove = onBackButton(() => {
        const s = useApp.getState();
        if (state.current.menuOpen) {
          state.current.closeMenu();
          return true;
        }
        if (s.view === "visualize" && s.mobileTab !== "code") {
          s.setMobileTab("code");
          return true;
        }
        if (s.view === "visualize") {
          s.setView("learn");
          return true;
        }
        return false;
      });
    });
    return () => {
      cancelled = true;
      remove?.();
    };
  }, []);
}

function useKeyboardShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "SELECT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const s = useApp.getState();
      if (s.view !== "visualize") return;
      if (e.key === " ") {
        e.preventDefault();
        if (s.playing) s.pause();
        else s.play();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        s.next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        s.prev();
      } else if (e.key === "Home") {
        e.preventDefault();
        s.reset();
      } else if (e.key === "End") {
        e.preventDefault();
        s.seek(Number.MAX_SAFE_INTEGER);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
