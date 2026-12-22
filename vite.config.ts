import { copyFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vitest/config";
import react from "@vitejs/plugin-react";

/**
 * Python runs on Pyodide (CPython compiled to WebAssembly). Its runtime files are
 * copied from node_modules into public/pyodide so the app works fully offline in
 * the browser, Electron and Android, with no CDN.
 */
function pyodideAssets(): Plugin {
  const files = ["pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];
  return {
    name: "pyodide-assets",
    buildStart() {
      const from = resolve(import.meta.dirname, "node_modules/pyodide");
      const to = resolve(import.meta.dirname, "public/pyodide");
      mkdirSync(to, { recursive: true });
      for (const f of files) {
        const src = resolve(from, f);
        const dst = resolve(to, f);
        if (!existsSync(dst) || statSync(dst).size !== statSync(src).size) copyFileSync(src, dst);
      }
    },
  };
}

export default defineConfig({
  // Relative asset paths so the same build loads from Electron's app:// scheme and Capacitor's WebView.
  base: "./",
  plugins: [react(), pyodideAssets()],
  // Pyodide loads its own files at run time; pre-bundling it breaks that.
  optimizeDeps: { exclude: ["pyodide"] },
  worker: { format: "es" },
  // Loaded from disk inside Electron/Capacitor, so a single bundle is fine.
  build: { outDir: "dist", target: "es2022", chunkSizeWarningLimit: 1600 },
  test: {
    environment: "jsdom",
    include: ["tests/unit/**/*.test.{ts,tsx}"],
    testTimeout: 30_000,
  },
});
