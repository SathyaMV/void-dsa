# Architecture

## The one rule

> Every panel renders from the same `TraceEvent` at the current cursor. Nothing animates on its own clock.

```
        input ──► Approach.run(input) ──► Trace { events[], result }
                   (instrumented TS)              │
                                                  ▼
                                    store: cursor, playing, speed
                                                  │  events[cursor]
            ┌──────────────┬──────────────────────┼───────────────────┬─────────────────┐
            ▼              ▼                      ▼                   ▼                 ▼
     Code editor     Explanation           Variable inspector    Visualizer        Controls
  lineOf[stepId]   steps[stepId].explain    vars / changed /     viz.structures    player.ts
  per language     (event, lang)            callStack            + focus + ops     (pure)
```

## Layers

| Layer | Folder | Depends on | Notes |
|---|---|---|---|
| Engine | `src/engine` | nothing | Types, `Recorder`, pure player transitions, marker parser, value formatting. No React, fully unit-tested. |
| Algorithms | `src/algorithms` | engine | Per approach: instrumented trace, explanations, real source files, complexity. |
| Visualizers | `src/viz` | engine types | One React renderer per `Structure` kind, registered in `registry.tsx`. |
| State | `src/state` | engine, algorithms | Zustand store. Builds traces, applies player transitions, persists preferences. |
| UI | `src/ui` | everything above | Panels and layouts. No algorithm-specific code. |
| Platform | `electron/`, `android/` | built `dist/` | Thin shells. The same web build runs in both. |

## Trace events

```ts
interface TraceEvent {
  index: number;
  stepId: string;            // logical step, the same in every language
  vars: VarMap;              // full snapshot: { left: { value: 0, kind: "int" }, ... }
  changed: VarChange[];      // diff against the previous event
  callStack: Frame[];        // for recursion depth and frames
  viz: VizFrame;             // structures (arrays, ...), badges, live stats
  ops: Op[];                 // what the step did: compare / assign / read / call / return
  focus: string[];           // visual ids this step touches: "arr[3]", "pointer:mid"
}
```

Why full snapshots instead of diffs: inputs are capped (small inputs, ≤5000 events, `TraceLimitError` beyond), so snapshots are cheap. Previous Step and seeking become exact by construction: we just render an earlier event. Events are deep-frozen.

## Step markers: one trace, three languages

The displayed code is ordinary source with trailing markers:

```js
const mid = Math.floor((left + right) / 2); // @step compute-mid
```
```python
mid = (left + right) // 2  # @step compute-mid
```

`parseSource()` strips the markers and builds `lineOf[stepId]`, `rangeOf[stepId]` and `stepsOn[line]`. One line can carry several ids (for example a `for` loop's init, check and increment). A step that spans several lines in one language marks the extra lines with `@step+ id` (Java's three-line swap is one step, like `[a, b] = [b, a]` in JS). Switching language keeps the cursor and only swaps the code and the line map.

### Variables per language

A `VarEntry` is `{ value, kind, blockEnded?, alt?, absentIn? }`:

- `blockEnded`: a block-scoped variable (JS `let`/`const`, Java locals) whose block has ended; Python keeps it.
- `absentIn`: the variable doesn't exist in that language at this moment (for example a Python `for` variable when the range was empty).
- `alt`: a different value in some languages (after `for (let j…)` ends, JS and Java have no `j`, while Python's `j` keeps the last value from the range).

`kit.ts` has helpers (`loopVar`, `loopVarS`) so traces get this right without thinking about it, and `effectiveValue` / `formatVar` read it for the current language. The recorder diffs variables **within the same call frame**, so in recursion a caller's `n` isn't reported as "changed" when a callee returns.

Language differences that change behavior are part of the trace, not hidden. Example: `mid` is block-scoped in JS and Java, so at the loop check the trace marks it `blockEnded`. The inspector shows it as *out of scope* in JS and Java and *still in scope* in Python, and the next assignment reads as "created" in JS/Java but "4 → 7" in Python.

## Proving the trace matches the real code

`scripts/parity/` (`npm run parity`, run in CI) has one target per approach:

1. evaluates the exact `.js` file shown in the app;
2. runs the `.py` file under `sys.settrace`, maps executed line numbers to step ids, and checks that the sequence **equals** the trace's sequence of step ids;
3. compiles and runs the `.java` file with a small harness;

and checks that all three results equal the trace engine's result on 80+ seeded random and edge-case inputs per approach (about 3,500 cases in total).

## Explanations

Each step has a `StepDef`:

- `label`: a short title ("Find the middle")
- `why`: a static, beginner-friendly reason the line exists
- `explain(event, { lang })`: dynamic text built from the event's values (`mid = Math.floor((0 + 9) / 2) = Math.floor(4.5) = 4`)

Step definitions live next to the trace in `trace.ts` (Binary Search keeps them in `explain.ts`).
- `langNotes`: per-language syntax notes

`tests/unit/approaches.test.ts` runs every approach of every problem on many inputs and renders every explanation in all three languages. It fails on `undefined`, `NaN` or `[object …]` in any explanation or variable, on missing step definitions or lines, and on input fixes that don't work.

## Hover and click on code lines

- **Hover** explains the line using its current execution if it's running now, else the next time it will run, else the last time it ran ("Runs next at step 9"). The visualizer previews that occurrence's `focus` elements.
- **Click** seeks to the next time the line runs (wrapping around), like an IDE's "run to cursor". If the line never runs for this input, a notice says so.

## Adding an algorithm

1. `src/algorithms/<name>/code/`: write the JS, Java and Python files with `@step` markers.
2. `trace.ts`: mirror the code. One `r.step(id, …)` per marked line execution, in real execution order, plus one `StepDef` per step id.
3. `index.ts`: export the `Approach` (sources, steps, complexity, `run`, optional `precondition` and `fix`).
4. Add it to a problem in `src/algorithms/problems/` and link it from a topic's lesson in `src/content/topics.ts`.
5. Add a parity target in `scripts/parity/targets/`.

The generic unit and e2e suites pick it up automatically: every step needs a definition and a line in all three languages, and every lesson link must visualize to the end.

## Adding a data structure visualizer

1. Add its state type to the `Structure` union in `engine/types.ts`.
2. Write `src/viz/<kind>/<Kind>View.tsx` (a pure function of `VizProps`).
3. Register it in `src/viz/registry.tsx`. TypeScript refuses to compile until every kind has a renderer.

## Platform shells

- **Windows (Electron).** Serves `dist/` from a privileged `app://` scheme (same approach as VoidDraw), so storage and fonts behave like a normal site. Sandboxed renderer, context isolation, no node integration, a single-instance lock, external links go to the default browser. Packaged by electron-builder as an NSIS installer and a portable zip. `--smoke-test` runs a hidden end-to-end check with a throwaway profile; the release workflow runs it on the unpacked build and on the installed app.
- **Android (Capacitor 7).** The same `dist/` runs in the WebView. The hardware back button closes the topic drawer, then goes back to the Code tab, then from Visualize to Learn, then minimizes the app. Release signing is read from environment variables (see the README); `versionCode` comes from CI. The release workflow installs and launches the APK on an emulator before publishing.
- **Layouts** are chosen by viewport: desktop (≥900px) is a resizable two-panel IDE; phone portrait uses Code / Visual / State tabs plus an explanation dock and touch controls; phone landscape (height ≤560px) uses a split screen that can be toggled.


## Running the learner's own code (v1.1)

Built-in approaches are traced by hand-written TypeScript. Edited code can't be, so it really runs, in a Web Worker so a runaway loop can't freeze the UI (`src/runtime/client.ts` terminates a worker that doesn't answer within 6 s):

| Language | How it runs | Where |
|---|---|---|
| JavaScript | Parsed with acorn and instrumented by inserting calls at statement boundaries (line numbers stay intact): `$$s(line, vars)` before each statement, `$$c(cond)` around conditions, `$$enter/$$leave` per function, `$$r(line, value)` for returns. | `runtime/js/instrument.ts` |
| Java | VoidDSA's own compiler: lexer, recursive-descent parser, and a single pass that type-checks (javac-style errors) and generates traced JavaScript with Java semantics. A runtime library implements `java.util` with Java's observable behaviour (HashMap bucket order, PriorityQueue sift order, ArrayDeque push-to-front, exceptions and messages). | `runtime/java/` |
| Python | CPython 3.14 on Pyodide, bundled (copied to `public/pyodide` at build time). A driver compiles the code as `<user>` and records `sys.settrace` line and return events. | `runtime/python/run.ts`, `runtime/pyWorker.ts` |

All three produce the same `RawStep` stream: line, kind, every frame's variables as tagged JSON (`RValue`, with stable object ids so a node is the same node at every step), condition results, return values and output length. `toTrace` turns that into the usual `TraceEvent[]`, so every panel works unchanged:

- **"After" semantics.** Tracers fire *before* a line runs; built-in traces show the state *after* it. Each line event therefore shows the next step's state within the same call. A line that calls a function shows the state before the call, and when the call returns, a *finish* event shows the line again with the result in place. `for` updates (`i++`) get their own step.
- **Only the learner's call is traced.** Building the input (e.g. linked-list nodes through the learner's own `ListNode`) happens before tracing switches on.
- **Auto-visualization** (`autoviz.ts`) infers structures from shapes, names and usage: index variables become pointers on the arrays they index, `left`/`right`-style pairs become the active range, objects with `next`/`left`+`right`/`children` become lists, trees and tries, adjacency lists named `graph`/`adj` become graphs, and stack/queue-named collections become stacks and queues.
- **Explanations** (`userApproach.ts`) are generated per line from what it did: the condition and its result, the expression assigned, list changes ("`arr[3]` becomes 9 (was 4)"), calls and returns.

Each approach has a harness entry (`runtime/entries.ts`) that says which function to call, how to build its arguments from the problem input, and how to normalise the result. The test suite runs every original source in all three languages through these runtimes (`runtime-originals.test.ts`, `runtime-python.test.ts`), and `tests/java-diff` compares the Java runner's output with a real JVM's.

Saved code lives in the persisted store (`userCode` per problem/approach/language, `customApproaches` per problem). `activeCode()` decides what runs: the unsaved draft after **Run**, a custom approach, saved code, or the built-in trace.
