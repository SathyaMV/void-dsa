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

Why full snapshots instead of diffs: inputs are capped (≤16 elements, ≤5000 events), so snapshots are cheap. Previous Step and seeking become exact by construction: we just render an earlier event. Events are deep-frozen.

## Step markers: one trace, three languages

The displayed code is ordinary source with trailing markers:

```js
const mid = Math.floor((left + right) / 2); // @step compute-mid
```
```python
mid = (left + right) // 2  # @step compute-mid
```

`parseSource()` strips the markers and builds `lineOf[stepId]` and `stepsOn[line]`. One line can carry several ids (for example a `for` loop's init, check and increment). Switching language keeps the cursor and only swaps the code and the line map.

Language differences that change behavior are part of the trace, not hidden. Example: `mid` is block-scoped in JS and Java, so at the loop check the trace marks it `blockEnded`. The inspector shows it as *out of scope* in JS and Java and *still in scope* in Python, and the next assignment reads as "created" in JS/Java but "4 → 7" in Python.

## Proving the trace matches the real code

`scripts/lang-parity.ts` (run in CI):

1. evaluates the exact `.js` file shown in the app;
2. runs the `.py` file under `sys.settrace`, maps executed line numbers to step ids, and checks that the sequence **equals** the trace's sequence of step ids;
3. compiles and runs the `.java` file with a small harness;

and checks that all three results equal the trace engine's result on 120+ generated and edge-case inputs.

## Explanations

Each step has a `StepDef`:

- `label`: a short title ("Find the middle")
- `why`: a static, beginner-friendly reason the line exists
- `explain(event, { lang })`: dynamic text built from the event's values (`mid = Math.floor((0 + 9) / 2) = Math.floor(4.5) = 4`)
- `langNotes`: per-language syntax notes

A unit test renders every explanation for every event of hundreds of inputs in all three languages, and fails on `undefined`, `NaN` or missing values.

## Hover and click on code lines

- **Hover** explains the line using its current execution if it's running now, else the next time it will run, else the last time it ran ("Runs next at step 9"). The visualizer previews that occurrence's `focus` elements.
- **Click** seeks to the next time the line runs (wrapping around), like an IDE's "run to cursor". If the line never runs for this input, a notice says so.

## Adding an algorithm

1. `src/algorithms/<name>/code/`: write the JS, Java and Python files with `@step` markers.
2. `trace.ts`: mirror the code. One `r.step(id, …)` per marked line execution, in real execution order.
3. `explain.ts`: one `StepDef` per step id.
4. `index.ts`: export the `Approach` (sources, steps, complexity, `run`).
5. Register it under a problem in `catalog.ts` and link the topic.
6. Add it to `scripts/lang-parity.ts`.

The unit tests check that every step id has a definition and a line in all three languages.

## Adding a data structure visualizer

1. Add its state type to the `Structure` union in `engine/types.ts`.
2. Write `src/viz/<kind>/<Kind>View.tsx` (a pure function of `VizProps`).
3. Register it in `src/viz/registry.tsx`. TypeScript refuses to compile until every kind has a renderer.

## Platform shells

- **Windows (Electron).** Serves `dist/` from a privileged `app://` scheme (same approach as VoidDraw), so storage and fonts behave like a normal site. Sandboxed renderer, context isolation, no node integration, external links go to the default browser. Packaged by electron-builder as an NSIS installer and a portable zip.
- **Android (Capacitor 7).** The same `dist/` runs in the WebView. Release signing is read from environment variables (see the README); `versionCode` comes from CI.
- **Layouts** are chosen by viewport: desktop (≥900px) is a resizable two-panel IDE; phone portrait uses Code / Visual / State tabs plus an explanation dock and touch controls; phone landscape (height ≤560px) uses a split screen that can be toggled.
