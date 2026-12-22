# VoidDSA

Learn data structures and algorithms by watching **every line of code execute**, on **Windows** and **Android**.

Pick a topic, read the short lesson, then press **Visualize it step by step**. Choose JavaScript, Java or Python and step through the real code. The editor highlights the running line. A plain-English explanation, built from the live values, says what that line just did and why it's there. The inspector shows exactly what changed (`left: 0 → 5`), and the visualization moves the pointers, nodes and elements. Every panel shows the same moment of execution, always.

![Binary Search at step 8: code, visualization, explanation and variables in sync](docs/screenshots/desktop-dark.png)

![Editing the Java code and running it: the visualizer follows the learner's own version](docs/screenshots/editing-java.png)

## What's inside

**34 topics in 4 categories, 22 problems, 49 step-by-step approaches**, each in JavaScript, Java and Python.

| Category | Topics |
|---|---|
| Foundations | Time Complexity, Space Complexity, Big O, Recursion, Iteration |
| Data Structures | Arrays, Strings, Linked Lists, Stacks, Queues, Hash Maps, Sets, Trees, Binary Search Trees, Heaps, Graphs, Tries |
| Algorithms | Linear Search, Binary Search, Bubble / Selection / Insertion / Merge / Quick Sort, BFS, DFS |
| Techniques | Two Pointers, Sliding Window, Prefix Sum, Hashing, Recursion, Backtracking, Greedy, Dynamic Programming |

Problems with several approaches let you compare them side by side: Two Sum (brute force vs hash map), Max Window Sum (brute force vs sliding window), Range Sum (brute force vs prefix sum), Contains Duplicate, Palindrome, Factorial (loop vs recursion), Fibonacci (recursion → memoization → tabulation → O(1) space), Coin Change (greedy vs DP, including where greedy is wrong), and all five sorts on the same input.

## Features

- **Edit and run your own code.** Press **✎ Edit** above any approach, change it (or write a different approach), and **▶ Run**. Your code really runs, line by line: JavaScript natively, Python on real CPython 3.14 (bundled, works offline), Java on VoidDSA's built-in Java compiler. The editor, explanations, variables, call stack and visualization all follow your version. **Save** keeps it as the code for that approach and language (it's marked ✎ and survives restarts); **↺ Original** brings the original back; **Save as a new approach** adds it to the Approach menu under "Your approaches". Errors are shown like the real tools report them, on the right line, with a tip: compile errors (`cannot find symbol`, `incompatible types: possible lossy conversion from double to int`, `missing return statement`…), runtime exceptions (`ArrayIndexOutOfBoundsException: Index 10 out of bounds for length 10`, `IndexError`, `TypeError: Cannot read properties of null`…), infinite loops and runaway recursion. **Run tests** checks your code against the reference answers on 12 inputs and lets you visualize the first one that fails.
- **Lessons.** Every topic has concept, real-world analogy, a real moment from the visualizer, how it works, the source code, a line-by-line walkthrough, time and space complexity, approaches, common mistakes and practice problems. Foundations topics include an interactive growth chart (1, log n, n, n log n, n², 2ⁿ).
- **Line-by-line execution.** Hover any line to see what it does and when it runs next; click it to run to that line ("this line never runs for this input" if it doesn't). Explanations are generated from each step's real values, never canned text.
- **Three languages, one execution.** Switching language keeps the same problem, approach and step and highlights the equivalent line. Real language differences are shown, not hidden: integer division, `len(arr)` vs `arr.length`, block scope (a loop's `mid` or `j` disappears in JS and Java but stays alive in Python), Java's three-line swap vs destructuring.
- **Visualizers** for arrays (boxes or bars, pointers, ranges, swap animation), linked lists, stacks, queues, hash maps (buckets or tables), binary trees and heaps, tries, graphs (with visited / frontier state), recursion trees and DP tables.
- **Controls.** Play, Pause, Resume, Next, Previous, Reset, Restart, a scrubber and 0.5× / 1× / 1.5× / 2× speed. Keyboard: `Space`, `←`, `→`, `Home`, `End`. Previous Step is exact, because each step is a full snapshot.
- **Inspector.** Variables with per-language types, highlighted changes, references, out-of-scope markers, a call stack with depth for recursion, and a clickable execution history.
- **Custom input** with validation, a random input of any allowed size, and one-click fixes (for example "Sort the array" for Binary Search).
- **Complexity** card for every approach (best / average / worst, space, why), a measured operations chart, and a comparison table across approaches.
- **Layouts.** Resizable two-panel IDE on desktop. On phones: Code / Visual / State tabs with an explanation dock and big touch controls, a landscape split screen, and the hardware back button.
- **Dark and light themes.** Language, theme, speed, inputs, completed lessons and progress are saved on the device. No account, no network, no tracking.

<p>
  <img src="docs/screenshots/learn.png" width="49%" alt="Lesson view">
  <img src="docs/screenshots/desktop-light-java.png" width="49%" alt="Java in the light theme, showing a Java language note">
</p>
<p>
  <img src="docs/screenshots/bubble.png" width="49%" alt="Bubble sort as bars">
  <img src="docs/screenshots/bst.png" width="49%" alt="Building a binary search tree">
</p>
<p>
  <img src="docs/screenshots/bfs.png" width="49%" alt="Breadth-first search with the queue">
  <img src="docs/screenshots/fib.png" width="49%" alt="Fibonacci tabulation">
</p>
<p>
  <img src="docs/screenshots/mobile-learn.png" width="24%" alt="Android: lesson">
  <img src="docs/screenshots/mobile-visual.png" width="24%" alt="Android: visual tab">
  <img src="docs/screenshots/landscape.png" width="49%" alt="Android landscape split">
</p>

## Your own code: what runs and how

| Language | Runs on | Notes |
|---|---|---|
| JavaScript | The app's own JavaScript engine, in a background worker | Your code is instrumented line by line; nothing is sent anywhere. |
| Python | CPython 3.14 compiled to WebAssembly (Pyodide), bundled with the app | The first run loads Python (a few seconds); later runs are instant. Works offline. |
| Java | VoidDSA's Java compiler, in a background worker | Checks your code like `javac` (types, imports, missing returns, static context…) and runs it with Java's semantics: `int` overflow, integer division, `char` arithmetic, `HashMap` iteration order, `PriorityQueue` layout and Java's exceptions and messages. It covers classes (including static nested classes), static and instance methods, constructors, arrays, `String`, `StringBuilder`, `Math`, `Arrays`, `Collections` and the `java.util` collections, lambdas and comparators, `switch`, labeled loops and `try`/`catch`. Not yet: inheritance (`extends`), interfaces, enums, records, streams and `Scanner` input. `long` values beyond ±2⁵³ lose precision. |

The visualizer calls your function with the problem's input, so keep the function's name and parameters (for Java, the class name too, with a `static` method). Anything you print appears in the **Output** tab. Runs stop after 5,000 steps or 6 seconds, so an infinite loop can't freeze the app.

Visualizations for your code are built from your variables: arrays and lists (with index variables as pointers and `left`/`right`, `lo`/`hi` drawn as the active range), linked lists (objects with `next`), binary trees (`left`/`right`), tries (`children` + an end flag), graphs (adjacency lists named `graph`/`adj`, coloured by `visited`), stacks, queues, maps and sets.

## Install

Download from the [latest release](https://github.com/SathyaMV/void-dsa/releases/latest).

**Windows 10/11 (x64)**
1. Download `VoidDSA-Setup-<version>.exe` and run it. Choose the install folder and finish.
2. The app isn't code-signed, so Windows SmartScreen may warn you. Click **More info → Run anyway**.
3. Prefer no installer? Download `VoidDSA-<version>-win-x64.zip`, unzip it anywhere and run `VoidDSA.exe`.

**Android 6.0+**
1. On your phone, download `VoidDSA-<version>.apk` and open it.
2. If asked, allow **Install unknown apps** for your browser or Files app, then tap **Install**.

**Updating.** Install the newer version over the old one, on either platform. Your settings and progress are kept. Android updates install in place because every release is signed with the same key.

**Uninstalling.** Windows: *Settings → Apps → VoidDSA → Uninstall*. Android: long-press the icon → *Uninstall*.

## Development

Requirements: Node 22+. For `npm run parity`: Python 3.10+ and JDK 17+. For Android builds: JDK 21 and the Android SDK (or Android Studio).

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # unit tests (Vitest), incl. every original source through the code-editing runtimes and Java-vs-JVM differential tests
npm run parity       # runs the real JS / Python / Java files against the trace engine
npx vite build && npm run e2e   # Playwright: desktop, every lesson, Android phone viewport
npm run typecheck
```

## Build

```bash
npm run build          # typecheck + web build → dist/
npm run electron       # run the desktop app against dist/
npm run dist:win       # Windows installer (NSIS) + portable zip → release/   (on Windows)
npm run android:sync   # web build → android/
npm run android:open   # open android/ in Android Studio
cd android && ./gradlew assembleRelease   # APK → android/app/build/outputs/apk/release/
```

The packaged desktop app has a self-test: `VoidDSA.exe --smoke-test` opens the app hidden with a clean profile, opens a lesson, runs a visualization to the end and exits with code 0 (pass) or 1 (fail), printing a JSON report. `--smoke-report=<file>` and `--smoke-shot=<png>` save the report and a screenshot.

## Releases and CI

| Workflow | When | What it does |
|---|---|---|
| `ci.yml` | Every push to `main` and every PR | Typecheck, unit tests, language parity, web build, Playwright e2e |
| `release.yml` | A tag `v*`, or *Run workflow* (a dry run, or a release with **Publish** ticked) | Tests → **Windows**: builds the installer and zip; the packaged app's self-test opens a lesson, runs a visualization, then edits and runs Java and Python; then it installs silently, self-tests the installed app and uninstalls → **Android**: builds a signed APK, verifies the signature, installs and launches it on an Android 14 emulator, then drives a debug build's WebView to run a lesson and edited Java and Python → reads both apps' screenshots with OCR → publishes a GitHub Release with all files |

To release:

```bash
npm version 1.1.0 --no-git-tag-version   # or edit package.json
git commit -am "release: v1.1.0"
git tag v1.1.0 && git push && git push --tags
```

Or, without pushing a tag: bump the version, push to `main`, then *Actions → Release → Run workflow* with **Publish** ticked. The workflow creates the tag `v<version>` itself. It refuses a tag that doesn't match `package.json`, and a version that was already released. Android's `versionCode` is the workflow run number, so it always increases.

## Environment configuration

The app has no runtime secrets and makes no network calls (Python's runtime ships inside the app). Only Android release signing needs configuration.

| Variable / secret | Used by | Meaning |
|---|---|---|
| `VOIDDSA_KEYSTORE` | `android/app/build.gradle` | Path to the release keystore (`.jks`). If unset, the APK is unsigned. |
| `VOIDDSA_KEYSTORE_PASSWORD` | `android/app/build.gradle` | Store and key password (key alias `voiddsa`). |
| `VERSION_CODE` | `android/app/build.gradle` | Android `versionCode`. Defaults to 1. |
| `VOIDDSA_KEYSTORE_B64` (repo secret) | `release.yml` | The keystore, base64-encoded. CI writes it to a temp file. |
| `VOIDDSA_KEYSTORE_PASSWORD` (repo secret) | `release.yml` | As above. |

Keystores, `signing/`, `.env*`, APKs and build output are gitignored. Keep a backup of the keystore: losing it means users must uninstall before they can install a new version.

## Project layout

| Path | What it is |
|---|---|
| `src/engine/` | Trace types, recorder, player (cursor logic), step-marker parser, value formatting. No React. |
| `src/algorithms/<approach>/` | `code/` (real JS, Java and Python with `@step` markers), `trace.ts` (instrumented logic and explanations), `index.ts` (metadata, complexity). |
| `src/algorithms/problems/` | Problems, input schemas and which approaches solve them. `catalog.ts` lists them all. |
| `src/content/topics.ts` | Categories, topics and lessons. |
| `src/runtime/` | Runs the learner's own code: JavaScript instrumenter, Java compiler and runtime library (`java/`), Python on Pyodide (`python/`), Web Workers, per-approach call harness, auto-visualization and trace conversion. |
| `src/viz/` | Visualizer registry plus one renderer per data structure. |
| `src/ui/` | Editor, controls, inspector, explanations, input, lessons, charts, layouts. |
| `src/state/store.ts` | App state (Zustand) with persisted preferences and progress. |
| `electron/` | Windows app shell (and the `--smoke-test` mode). |
| `android/` | Android app (Capacitor). |
| `scripts/parity/` | Runs the real JS, Python and Java sources against the trace engine. |
| `tests/unit`, `tests/e2e` | Vitest and Playwright tests. |
| `tests/java-diff/` | Java programs with the output a real JVM printed; the Java runner must match it exactly. |
| `scripts/android-smoke.mjs` | Drives the Android WebView on an emulator or device (used by the release workflow). |
| `docs/` | [Architecture](docs/ARCHITECTURE.md), [decision records](docs/decisions), screenshots. |

## License

MIT. See [LICENSE](LICENSE).
