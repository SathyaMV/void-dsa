# VoidDSA

Learn data structures and algorithms by watching **every line of code execute**, on **Windows** and **Android**.

Pick a topic, read the short lesson, then press **Visualize it step by step**. Choose JavaScript, Java or Python and step through the real code. The editor highlights the running line. A plain-English explanation, built from the live values, says what that line just did and why it's there. The inspector shows exactly what changed (`left: 0 → 5`), and the visualization moves the pointers, nodes and elements. Every panel shows the same moment of execution, always.

![Binary Search at step 8: code, visualization, explanation and variables in sync](docs/screenshots/desktop-dark.png)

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
npm test             # unit tests (Vitest)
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
| `release.yml` | A tag `v*`, or *Run workflow* (a dry run, or a release with **Publish** ticked) | Tests → **Windows**: builds the installer and zip, runs the packaged app's smoke test, silently installs, smoke-tests the installed app and uninstalls → **Android**: builds a signed APK, verifies the signature, installs and launches it on an Android 14 emulator and fails on any crash → publishes a GitHub Release with all files (tags only) |

To release:

```bash
npm version 1.1.0 --no-git-tag-version   # or edit package.json
git commit -am "release: v1.1.0"
git tag v1.1.0 && git push && git push --tags
```

Or, without pushing a tag: bump the version, push to `main`, then *Actions → Release → Run workflow* with **Publish** ticked. The workflow creates the tag `v<version>` itself. It refuses a tag that doesn't match `package.json`, and a version that was already released. Android's `versionCode` is the workflow run number, so it always increases.

## Environment configuration

The app has no runtime secrets and makes no network calls. Only Android release signing needs configuration.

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
| `src/viz/` | Visualizer registry plus one renderer per data structure. |
| `src/ui/` | Editor, controls, inspector, explanations, input, lessons, charts, layouts. |
| `src/state/store.ts` | App state (Zustand) with persisted preferences and progress. |
| `electron/` | Windows app shell (and the `--smoke-test` mode). |
| `android/` | Android app (Capacitor). |
| `scripts/parity/` | Runs the real JS, Python and Java sources against the trace engine. |
| `tests/unit`, `tests/e2e` | Vitest and Playwright tests. |
| `docs/` | [Architecture](docs/ARCHITECTURE.md), [decision records](docs/decisions), screenshots. |

## License

MIT. See [LICENSE](LICENSE).
