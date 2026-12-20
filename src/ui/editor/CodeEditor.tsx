import { java } from "@codemirror/lang-java";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { Compartment, EditorState, RangeSetBuilder, StateEffect, StateField } from "@codemirror/state";
import { Decoration, type DecorationSet, EditorView, GutterMarker, gutter, lineNumbers } from "@codemirror/view";
import { tags as t } from "@lezer/highlight";
import { useEffect, useRef } from "react";
import type { LanguageId } from "../../engine/types";

interface Marks {
  /** Executing line range (a step may span several lines in one language). */
  current: readonly [number, number] | null;
  hover: number | null;
  executable: ReadonlySet<number>;
}

const setMarks = StateEffect.define<Marks>();

const marksField = StateField.define<Marks>({
  create: () => ({ current: null, hover: null, executable: new Set() }),
  update: (value, tr) => {
    for (const e of tr.effects) if (e.is(setMarks)) return e.value;
    return value;
  },
});

const lineDecorations = EditorView.decorations.compute([marksField], (state): DecorationSet => {
  const { current, hover, executable } = state.field(marksField);
  const b = new RangeSetBuilder<Decoration>();
  for (let n = 1; n <= state.doc.lines; n++) {
    const classes: string[] = [];
    if (executable.has(n)) classes.push("cm-executable");
    if (n === hover) classes.push("cm-hover-line");
    if (current && n >= current[0] && n <= current[1]) classes.push(n === current[0] ? "cm-exec-line" : "cm-exec-line cm-exec-cont");
    if (classes.length) b.add(state.doc.line(n).from, state.doc.line(n).from, Decoration.line({ class: classes.join(" ") }));
  }
  return b.finish();
});

class ArrowMarker extends GutterMarker {
  override toDOM() {
    const el = document.createElement("span");
    el.className = "cm-exec-arrow";
    el.textContent = "▶";
    el.setAttribute("aria-label", "current line");
    return el;
  }
}
const arrow = new ArrowMarker();

const execGutter = gutter({
  class: "cm-exec-gutter",
  lineMarker: (view, line) => {
    const { current } = view.state.field(marksField);
    return current !== null && view.state.doc.lineAt(line.from).number === current[0] ? arrow : null;
  },
  lineMarkerChange: (u) => u.transactions.some((tr) => tr.effects.some((e) => e.is(setMarks))),
  initialSpacer: () => arrow,
});

// Token classes; colors live in CSS so the theme switches without rebuilding the editor.
const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.definitionKeyword, t.moduleKeyword, t.operatorKeyword, t.modifier], class: "tok-kw" },
  { tag: [t.number, t.bool, t.null, t.atom], class: "tok-num" },
  { tag: [t.string, t.special(t.string)], class: "tok-str" },
  { tag: [t.comment, t.lineComment, t.blockComment], class: "tok-com" },
  { tag: [t.function(t.variableName), t.function(t.definition(t.variableName)), t.function(t.propertyName)], class: "tok-fn" },
  { tag: [t.typeName, t.className, t.standard(t.variableName)], class: "tok-type" },
  { tag: [t.propertyName], class: "tok-prop" },
  { tag: [t.operator, t.compareOperator, t.arithmeticOperator, t.logicOperator], class: "tok-op" },
  { tag: [t.definition(t.variableName)], class: "tok-def" },
]);

const langExtension = (lang: LanguageId) => (lang === "javascript" ? javascript() : lang === "java" ? java() : python());

export interface CodeEditorProps {
  code: string;
  lang: LanguageId;
  currentRange: readonly [number, number] | null;
  hoverLine: number | null;
  executableLines: ReadonlySet<number>;
  onHoverLine: (line: number | null, rect: DOMRect | null) => void;
  onClickLine: (line: number) => void;
}

export function CodeEditor(props: CodeEditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const langCompartment = useRef(new Compartment());
  // Latest callbacks without recreating the editor.
  const cb = useRef(props);
  cb.current = props;

  useEffect(() => {
    if (!host.current) return;
    const lineFromEvent = (v: EditorView, e: MouseEvent) => {
      const pos = v.posAtCoords({ x: e.clientX, y: e.clientY }, false);
      return v.state.doc.lineAt(pos).number;
    };
    const v = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: props.code,
        extensions: [
          lineNumbers(),
          execGutter,
          marksField,
          lineDecorations,
          syntaxHighlighting(highlight),
          langCompartment.current.of(langExtension(props.lang)),
          EditorState.readOnly.of(true),
          EditorView.editable.of(false),
          EditorView.contentAttributes.of({ "aria-label": "Algorithm source code", tabindex: "0" }),
          EditorView.domEventHandlers({
            mousemove: (e, v) => {
              const line = lineFromEvent(v, e);
              if (!cb.current.executableLines.has(line)) return cb.current.onHoverLine(null, null);
              const dom = v.domAtPos(v.state.doc.line(line).from).node;
              const el = (dom instanceof Element ? dom : dom.parentElement)?.closest(".cm-line");
              cb.current.onHoverLine(line, el?.getBoundingClientRect() ?? null);
            },
            mouseleave: () => cb.current.onHoverLine(null, null),
            click: (e, v) => {
              const line = lineFromEvent(v, e);
              if (cb.current.executableLines.has(line)) cb.current.onClickLine(line);
            },
          }),
        ],
      }),
    });
    view.current = v;
    return () => {
      v.destroy();
      view.current = null;
    };
    // The editor is created once; later prop changes are applied below.
      }, []);

  // Language change: swap the document and the parser together.
  useEffect(() => {
    const v = view.current;
    if (!v) return;
    if (v.state.doc.toString() !== props.code) {
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: props.code } });
    }
    v.dispatch({ effects: langCompartment.current.reconfigure(langExtension(props.lang)) });
  }, [props.code, props.lang]);

  useEffect(() => {
    const v = view.current;
    if (!v) return;
    v.dispatch({ effects: setMarks.of({ current: props.currentRange, hover: props.hoverLine, executable: props.executableLines }) });
  }, [props.currentRange, props.hoverLine, props.executableLines, props.code]);

  // Keep the executing line visible (only when it moves, not on hover).
  useEffect(() => {
    const v = view.current;
    const first = props.currentRange?.[0] ?? null;
    if (!v || first === null || first > v.state.doc.lines) return;
    const effects: StateEffect<unknown>[] = [EditorView.scrollIntoView(v.state.doc.line(first).from, { y: "nearest", yMargin: 48 })];
    v.dispatch({ effects });
  }, [props.currentRange?.[0], props.code]);

  return <div className="code-editor" ref={host} data-testid="code-editor" />;
}
