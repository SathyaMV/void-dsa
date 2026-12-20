# VoidDSA

Learn data structures and algorithms by watching **every line of code execute**, on **Windows** and **Android**.

Pick an algorithm and a language (JavaScript, Java or Python), then step through it. The code editor highlights the line that's running. A plain-English explanation, built from the live values, says what that line just did and why it's needed. The variable inspector shows exactly what changed (`left: 0 → 5`). The visualization moves the pointers and highlights the elements. All four always show the same moment of execution.

![Desktop: Binary Search at step 7](docs/screenshots/desktop-dark.png)

## Status

| Phase | Scope | State |
|---|---|---|
| 1. Foundation | Cross-platform setup, IDE layout, theme, navigation, code editor | ✅ |
| 2. Execution engine | Deterministic traces, line highlighting, variable inspector, step controls, exact Previous Step | ✅ |
| 3. First visualizations | Arrays ✅, Binary Search ✅ · Linear Search, Bubble Sort, Two Sum | 🚧 |
| 4. Multi-language | JS / Java / Python for every algorithm, parity checks | Binary Search ✅ |
| 5–8 | More data structures, lessons, platform polish, releases | Planned |

## Features (current)

- **Line-by-line execution.** Hover any executable line to see what it does and when it runs next. Click it to run to that line. The explanation for every step is generated from that step's real values.
- **Three languages, one execution.** Switching language keeps you on the same step and highlights the equivalent line. Explanations add language notes such as `Math.floor` vs `//` vs Java integer division, `arr.length` vs `len(arr)`, and block scope (`mid` disappears after each loop pass in JS and Java, but stays alive in Python).
- **Controls.** Play, Pause, Resume, Next, Previous, Reset, Restart, a scrubber, and 0.5× / 1× / 1.5× / 2× speed. Keyboard: `Space`, `←`, `→`, `Home`, `End`.
- **Inspector.** Variables with per-language types (`number` / `int` / `int`), highlighted changes, references, call stack with depth, and a clickable execution history.
- **Custom input.** Your own array and target, or a random input of any size. Inputs are validated, and if Binary Search gets an unsorted array it offers to sort it.
- **Complexity.** Best, average and worst case, space, why, and what that means for your specific input.
- **Layouts.** A resizable two-panel IDE on desktop. On phones: Code / Visual / State tabs with an explanation dock and big touch controls. In landscape, a split screen.
- **Themes and persistence.** Dark and light themes. Language, theme, speed, inputs and progress are saved locally.

<p>
  <img src="docs/screenshots/desktop-hover.png" width="49%" alt="Hovering a line explains it">
  <img src="docs/screenshots/desktop-light-java.png" width="49%" alt="Java, light theme">
</p>
<p>
  <img src="docs/screenshots/mobile-code.png" width="24%" alt="Android: code tab">
  <img src="docs/screenshots/mobile-visual.png" width="24%" alt="Android: visual tab">
  <img src="docs/screenshots/mobile-state.png" width="24%" alt="Android: state tab">
</p>
<img src="docs/screenshots/landscape.png" width="60%" alt="Android landscape split">

## How it works (short version)

Each algorithm is written once as **instrumented TypeScript** that records a list of immutable `TraceEvent`s: the step id, a full variable snapshot, what changed, the call stack and the visual state. The JS, Java and Python files are real source code with `// @step id` markers that tie lines to step ids. Every panel renders from the event at the cursor, so nothing can drift out of sync, and Previous Step simply shows an earlier snapshot.

`npm run parity` runs the **actual** `.js`, `.py` and `.java` files on 120+ inputs and checks that they return the same results as the trace engine. For Python it also records the lines that really execute (via `sys.settrace`) and checks that they match the trace step for step.

Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · decisions in [docs/decisions](docs/decisions).

## Install

Releases are not published yet (Phase 8). Once they are:

- **Windows:** download `VoidDSA-Setup-<version>.exe` from the latest GitHub Release and run it, or use the portable `VoidDSA-<version>-win-x64.zip`. The app is unsigned, so on the SmartScreen warning click *More info* → *Run anyway*. To update, install the newer version over the old one; your progress is kept.
- **Android:** download `VoidDSA-<version>.apk` on the phone and open it. Allow *Install unknown apps* for your browser or Files app. Newer APKs install over the old one (same signing key) and keep your progress.

## Development

Requirements: Node 22+. For `npm run parity`, also Python 3.10+ and JDK 17+. For Android builds: JDK 21 and the Android SDK (or Android Studio).

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # unit tests (Vitest)
npm run parity       # real JS / Python / Java vs the trace engine
npm run e2e          # Playwright: desktop + Android phone viewport (builds needed: npx vite build)
npm run typecheck
```

## Build

```bash
npm run build          # typecheck + web build → dist/
npm run electron       # run the desktop shell against dist/
npm run dist:win       # Windows installer (NSIS) + portable zip → release/   (run on Windows)
npm run android:sync   # web build → android/
npm run android:open   # open android/ in Android Studio
cd android && ./gradlew assembleRelease   # APK → android/app/build/outputs/apk/release/
```

## Environment configuration

The app has no runtime secrets and makes no network calls. Only Android release signing needs configuration:

| Variable | Used by | Meaning |
|---|---|---|
| `VOIDDSA_KEYSTORE` | `android/app/build.gradle` | Path to the release keystore (`.jks`). If unset, the APK is built unsigned. |
| `VOIDDSA_KEYSTORE_PASSWORD` | `android/app/build.gradle` | Store and key password (key alias `voiddsa`). |
| `VERSION_CODE` | `android/app/build.gradle` | Android `versionCode`; CI uses the GitHub run number. Defaults to 1. |

The version name comes from `package.json`. Keystores, `signing/`, `.env*`, APKs and build output are all gitignored. In CI the keystore comes from repository secrets.

## Project layout

| Path | What it is |
|---|---|
| `src/engine/` | Trace types, recorder, player (cursor logic), step-marker parser, formatting. No React. |
| `src/algorithms/<name>/` | `trace.ts` (instrumented logic), `explain.ts` (live explanations), `code/` (real JS/Java/Python with markers), `index.ts` (approach metadata). |
| `src/algorithms/catalog.ts` | Problems, approaches and the learning map. |
| `src/viz/` | Visualizer registry plus one renderer per data structure. |
| `src/ui/` | Editor, controls, inspector, explanation, input, layouts. |
| `src/state/store.ts` | App state (Zustand), with persisted preferences and progress. |
| `electron/` | Windows shell. |
| `android/` | Android app (Capacitor). |
| `scripts/lang-parity.ts` | Cross-language parity check. |
| `tests/unit`, `tests/e2e` | Vitest and Playwright tests. |

## License

MIT. See [LICENSE](LICENSE).
