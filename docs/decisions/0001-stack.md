# ADR 0001: React + TypeScript + Electron + Capacitor

**Status:** Accepted (2026-12-20)

## Context

The app has to run on Windows and Android from one codebase, with an IDE-grade code editor, smooth animations and type safety. VoidDraw already ships to both platforms with React + Vite + Electron + Capacitor, including signed APK builds on GitHub Actions.

## Decision

- React 19 + TypeScript (strict, `noUncheckedIndexedAccess`) + Vite
- Electron for Windows (NSIS installer + portable zip), Capacitor 7 for Android
- CodeMirror 6 for the editor, because Monaco works badly with Android touch and soft keyboards, and CodeMirror's decorations and gutters make execution-line markers easy
- Zustand for state, with `persist` to localStorage (works in both Electron's `app://` origin and Capacitor's WebView)
- Framer Motion for pointer and range transitions; CSS transitions for cell tones
- Vitest (unit), Playwright (end-to-end on a desktop and a Pixel 7 viewport)

## Alternatives considered

- **Flutter:** truly native rendering, but it would mean rebuilding the editor, the release pipeline and the signing setup that VoidDraw already proved.
- **Tauri:** a smaller Windows binary, but Android support is newer and the team's existing pipeline is Electron.
- **Monaco:** a richer editor, but poor on mobile and heavy.

## Consequences

- One web build (`dist/`) runs everywhere. Platform code lives only in `electron/` and `android/`.
- The Windows build is ~100 MB (Chromium). That's acceptable for a desktop learning app.

## Update (v1.0.0)

- Electron moved from 38 to 45 to pick up security fixes reported by `npm audit`. The shipped dependencies have no known vulnerabilities; the remaining advisories are in build-time tools only.
- Releases are built and tested entirely in GitHub Actions (`release.yml`), including the Windows installer, unlike VoidDraw where the Windows zip is built locally.
