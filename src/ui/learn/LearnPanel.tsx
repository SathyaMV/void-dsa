import { useMemo } from "react";
import { findProblem } from "../../algorithms/catalog";
import { CATEGORIES, TOPICS } from "../../content/topics";
import { useApp } from "../../state/store";
import { StructureView } from "../../viz/registry";
import { CodeEditor } from "../editor/CodeEditor";
import { explainEvent } from "../explain/explainEvent";
import { RichText } from "../explain/RichText";
import { GrowthChart, OpsChart } from "./charts";

/**
 * The lesson for the current topic. Every visual here comes from a real run of
 * the topic's algorithm on its default input; nothing is a canned picture.
 */
export function LearnPanel() {
  const topicId = useApp((s) => s.topicId);
  const lang = useApp((s) => s.lang);
  const speed = useApp((s) => s.speed);
  const completed = useApp((s) => s.completed);
  const selectTopic = useApp((s) => s.selectTopic);
  const selectProblem = useApp((s) => s.selectProblem);
  const setView = useApp((s) => s.setView);
  const seek = useApp((s) => s.seek);
  const topic = TOPICS[topicId] ?? Object.values(TOPICS)[0]!;
  const category = CATEGORIES.find((c) => c.topics.includes(topic.id));
  const link = topic.links[0];
  const problem = link ? findProblem(link.problemId) : undefined;
  const approach = problem?.approaches.find((a) => a.id === link?.approachId);

  const preview = useMemo(() => {
    if (!problem || !approach) return null;
    const trace = approach.run(problem.defaultInput);
    // A moment from the middle of the run, where something interesting is happening.
    const target = Math.floor(trace.events.length * 0.45);
    const idx = trace.events.findIndex((e, k) => k >= target && e.ops.some((o) => o.type === "compare" || o.type === "swap" || o.type === "assign"));
    const index = idx === -1 ? target : idx;
    const event = trace.events[index]!;
    return { trace, index, event, ex: explainEvent(approach, event, lang, problem.defaultInput, trace.events) };
  }, [problem, approach, lang]);

  const open = (problemId: string, approachId: string, at?: number) => {
    selectProblem(problemId, approachId);
    setView("visualize");
    if (at !== undefined) seek(at);
  };

  const source = approach?.sources[lang];
  const lineSteps = source
    ? Object.entries(source.startsOn)
        .map(([line, ids]) => ({ line: Number(line), id: ids[0] as string }))
        .sort((a, b) => a.line - b.line)
    : [];
  const order = category?.topics ?? [];
  const pos = order.indexOf(topic.id);
  const next = pos >= 0 && pos < order.length - 1 ? TOPICS[order[pos + 1] as string] : undefined;

  return (
    <article className="lesson" data-testid="lesson">
      <header className="lesson__head">
        <span className="lesson__cat">{category?.title}</span>
        <h1>{topic.title}</h1>
        <p className="lesson__summary">{topic.summary}</p>
        {link && (
          <div className="lesson__cta">
            <button className="btn btn--accent btn--lg" onClick={() => open(link.problemId, link.approachId)} data-testid="visualize-it">
              Visualize it step by step
            </button>
          </div>
        )}
      </header>

      <Section n={1} title="Concept">
        <p>{topic.lesson.concept}</p>
      </Section>

      <Section n={2} title="Real-world analogy">
        <p className="lesson__analogy">{topic.lesson.analogy}</p>
      </Section>

      {preview && approach && problem && (
        <Section n={3} title="Visual explanation">
          <p className="muted small">
            A real moment from running {approach.label} on its default input (step {preview.index + 1} of {preview.trace.events.length}).
          </p>
          <div className="lesson__preview">
            {preview.event.viz.structures.map((s) => (
              <StructureView key={s.id} structure={s} focus={new Set(preview.event.focus)} preview={false} speed={speed} />
            ))}
          </div>
          <p className="lesson__caption">
            <strong>{preview.ex.label}.</strong> <RichText text={preview.ex.what} />
          </p>
          <button className="btn" onClick={() => open(problem.id, approach.id, preview.index)}>
            Open this moment in the visualizer
          </button>
        </Section>
      )}

      <Section n={4} title="How it works">
        <ol className="lesson__steps">
          {topic.lesson.how.map((h, k) => (
            <li key={k}>
              <RichText text={h} />
            </li>
          ))}
        </ol>
      </Section>

      {topic.widget === "growth" && (
        <Section n={4.5} title="See the growth rates" hideNumber>
          <GrowthChart />
        </Section>
      )}

      {source && approach && (
        <Section n={5} title={`Source code (${lang === "javascript" ? "JavaScript" : lang === "java" ? "Java" : "Python"})`}>
          <div className="lesson__code">
            <CodeEditor code={source.code} lang={lang} currentRange={null} hoverLine={null} executableLines={new Set()} onHoverLine={() => {}} onClickLine={() => {}} />
          </div>
          <p className="muted small">Switch the language in the Visualize view; the lesson follows.</p>
        </Section>
      )}

      {source && approach && (
        <Section n={6} title="Line by line">
          <table className="lesson__lines">
            <tbody>
              {lineSteps.map(({ line, id }) => {
                const def = approach.steps[id];
                if (!def) return null;
                return (
                  <tr key={line}>
                    <td className="lesson__lineno">L{line}</td>
                    <td>
                      <strong>{def.label}.</strong> <RichText text={def.why} />
                      {def.langNotes?.[lang] && (
                        <span className="lesson__note">
                          {" "}
                          <RichText text={def.langNotes[lang] as string} />
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Section>
      )}

      {approach && (
        <Section n={7} title="Time and space complexity">
          <div className="complexity__grid">
            {(["best", "average", "worst", "space"] as const).map((k) => (
              <div key={k} className="complexity__cell">
                <span className="complexity__label">{k === "space" ? "Space" : `${k[0]!.toUpperCase()}${k.slice(1)} time`}</span>
                <span className="complexity__value">{approach.complexity[k]}</span>
              </div>
            ))}
          </div>
          <p>{approach.complexity.why}</p>
          {problem && <OpsChart problem={problem} current={approach.id} />}
        </Section>
      )}

      {topic.links.length > 0 && (
        <Section n={8} title="Approaches and visualizations">
          {problem?.comparison && topic.links.every((l) => l.problemId === problem.id) && <p>{problem.comparison}</p>}
          <ul className="lesson__links">
            {topic.links.map((l) => {
              const p = findProblem(l.problemId);
              const a = p?.approaches.find((x) => x.id === l.approachId);
              if (!p || !a) return null;
              const done = completed[`${l.problemId}/${l.approachId}`];
              return (
                <li key={`${l.problemId}/${l.approachId}`}>
                  <button className="lesson__link" onClick={() => open(l.problemId, l.approachId)} data-link={`${l.problemId}/${l.approachId}`}>
                    <span>
                      <strong>{a.label}</strong> <span className="muted">· {p.title}</span>
                      <span className="lesson__link-sum">{a.summary}</span>
                    </span>
                    <span className="lesson__link-meta">
                      <code>{a.complexity.worst}</code>
                      {done && <span className="chip chip--new">done</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <Section n={9} title="Common mistakes">
        <ul className="lesson__bullets">
          {topic.lesson.mistakes.map((m, k) => (
            <li key={k}>
              <RichText text={m} />
            </li>
          ))}
        </ul>
      </Section>

      <Section n={10} title="Practice problems">
        <ul className="lesson__practice">
          {topic.lesson.practice.map((p, k) => (
            <li key={k}>
              <strong>{p.title}</strong>
              <details>
                <summary>Hint</summary>
                <RichText text={p.hint} />
              </details>
            </li>
          ))}
        </ul>
      </Section>

      {next && (
        <footer className="lesson__next">
          <span className="muted small">Next in {category?.title}</span>
          <button className="btn" onClick={() => selectTopic(next.id)}>
            {next.title} →
          </button>
        </footer>
      )}
    </article>
  );
}

function Section({ n, title, children, hideNumber = false }: { n: number; title: string; children: React.ReactNode; hideNumber?: boolean }) {
  return (
    <section className="lesson__section">
      <h2>
        {!hideNumber && <span className="lesson__num">{n}</span>}
        {title}
      </h2>
      {children}
    </section>
  );
}
