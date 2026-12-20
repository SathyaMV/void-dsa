import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Relative asset paths so the same build loads from Electron's app:// scheme and Capacitor's WebView.
  base: "./",
  plugins: [react()],
  // Loaded from disk inside Electron/Capacitor, so a single bundle is fine.
  build: { outDir: "dist", target: "es2022", chunkSizeWarningLimit: 1600 },
  test: {
    environment: "jsdom",
    include: ["tests/unit/**/*.test.{ts,tsx}"],
  },
});
