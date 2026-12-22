# 0003: Running the learner's own code

## Context

Learners want to change an approach, or write a different one, and watch it run. The visualizer was built on hand-written traces (ADR 0002), which only exist for the original code. The app must stay offline on Windows and Android, keep JavaScript, Java and Python, and report errors the way the real tools do.

## Decision

Run the edited code for real, in Web Workers, and convert what happened into the same `TraceEvent` stream the panels already render.

- **JavaScript:** instrument with acorn and run in the worker.
- **Python:** bundle Pyodide (CPython 3.14 → WebAssembly) and trace with `sys.settrace`. It costs ~13 MB uncompressed (about 5 MB more in the APK) and a few seconds to load the first time, in exchange for real CPython behaviour and error messages.
- **Java:** a purpose-built compiler for the subset DSA code uses, generating traced JavaScript with Java semantics, plus a runtime library that mimics `java.util`'s observable behaviour. A JVM in the browser (CheerpJ, TeaVM's javac) is either online-only, large, or both; a subset compiler gives javac-style errors, runs offline, and is verified against a real JVM by differential tests.

## Consequences

- Visualizations for user code are inferred (shapes, names, usage) rather than authored, so they're good for common DSA code but less tailored than the built-in ones; explanations are generic per line.
- The Java runner doesn't support inheritance, interfaces, enums, records, streams or `Scanner` yet, and `long` loses precision beyond ±2⁵³. Unsupported features give a clear "Not supported yet" error instead of wrong behaviour.
- Every original source in all three languages runs through the new runtimes in CI, so regressions in either the runtimes or the sources are caught.
