# ADR 0002: Deterministic trace engine with language-neutral step ids

**Status:** Accepted (2026-12-20)

## Context

The editor highlight, explanation, variable inspector and visualization must always show the same moment of execution, in three languages, with exact Previous Step. Running arbitrary user code in three runtimes on a phone is out of scope for the first version.

## Decision

- Each approach is implemented once as instrumented TypeScript that records immutable, full-snapshot `TraceEvent`s.
- Displayed code is real JS, Java and Python with `@step` markers that map lines to language-neutral step ids.
- Every UI panel is a pure function of `events[cursor]`. The player is a pure state machine.
- CI proves the instrumented trace matches the real code: results for all three languages, and the executed line sequence for Python via `sys.settrace`.
- Explanations are functions of the event, never static strings with baked-in values.

## Consequences

- Synchronization and back-stepping are correct by construction.
- Each algorithm is written four times (trace + 3 languages). The parity check keeps them honest.
- Language-specific behavior that the learner should see (block scope, integer division) is modeled explicitly in the trace and the explanations.
- Running arbitrary user-written code is not supported yet; custom inputs are.
