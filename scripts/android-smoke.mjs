/**
 * Drives VoidDSA's WebView on a connected Android device or emulator (debug
 * build, so the WebView is debuggable): opens a lesson, steps a visualization,
 * then edits and runs Java and Python (Pyodide inside the Android WebView).
 *
 * Usage: node scripts/android-smoke.mjs [report.json] [screenshot.png]
 */
import { writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";

const [reportPath = "android-smoke.json", shotPath = "android-smoke.png"] = process.argv.slice(2);
const PKG = "com.voiddsa.app";
const adb = (...args) => execFileSync("adb", args, { encoding: "utf8" }).trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const report = { webview: "", lesson: false, visualize: false, steps: 0, editedJava: false, python: false, reattached: 0, console: [], errors: [] };
let page;
let browser;
let forwardedPid = "";

/**
 * Connects to the app's WebView over the DevTools protocol (debug build) and
 * returns its live page. Android can destroy and recreate the WebView (same
 * process, new page), so callers ask again whenever the page has gone away.
 */
async function attach() {
  for (let tries = 0; tries < 60; tries++) {
    const pid = adb("shell", "pidof", PKG).split(/\s+/)[0] ?? "";
    if (pid && pid !== forwardedPid) {
      await browser?.close().catch(() => {});
      browser = undefined;
      adb("forward", "tcp:9333", `localabstract:webview_devtools_remote_${pid}`);
      forwardedPid = pid;
    }
    if (pid) {
      try {
        browser ??= await chromium.connectOverCDP("http://127.0.0.1:9333");
        const pages = browser.contexts().flatMap((c) => c.pages()).filter((p) => !p.isClosed());
        const live = pages.at(-1);
        if (live && live !== page) {
          page = live;
          page.setDefaultTimeout(30_000);
          page.on("console", (m) => m.type() === "error" && report.console.push(m.text().slice(0, 300)));
          page.on("pageerror", (e) => report.console.push(`pageerror: ${String(e).slice(0, 300)}`));
          page.on("crash", () => report.console.push("renderer crashed"));
          return page;
        }
      } catch {
        await browser?.close().catch(() => {});
        browser = undefined;
      }
    }
    await sleep(2000);
  }
  throw new Error("Could not attach to the VoidDSA WebView.");
}

/** Runs a step; if the page went away, re-attaches and retries (twice at most). */
async function step(name, fn) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (e) {
      if (attempt >= 2 || !/closed|crash|Target/i.test(String(e))) throw e;
      report.reattached++;
      report.console.push(`${name}: ${String(e).split("\n")[0]}; re-attaching`);
      await sleep(3000);
      await attach();
    }
  }
}
try {
  report.webview = adb("shell", "dumpsys package com.google.android.webview | grep versionName").split("\n")[0].trim();
  adb("shell", "am", "start", "-W", "-n", `${PKG}/.MainActivity`);
  await sleep(5000);
  await attach();

  await step("lesson", () => page.waitForSelector("[data-testid=lesson] h1"));
  report.lesson = true;
  await step("visualize", async () => {
    if (await page.$("[data-testid=view-visualize]")) await page.click("[data-testid=view-visualize]");
    await page.waitForSelector("[data-testid=viz]");
  });
  report.visualize = true;
  const total = async () => Number(((await page.textContent("[data-testid=step-count]")) ?? "").split("/")[1]);
  report.steps = await step("steps", total);

  const runOriginal = async (lang, timeout) => step(lang, async () => {
    await page.click("[role=tab]:has-text('Code')");
    await page.selectOption("[data-testid=lang-select]", lang);
    await page.click("[data-testid=edit-code]");
    await page.click("[data-testid=run-code]");
    await page.waitForFunction(
      () => !document.querySelector("[data-testid=run-status]") && Number((document.querySelector("[data-testid=step-count]")?.textContent ?? "").split("/")[1]) > 0,
      undefined,
      { timeout },
    );
    const err = await page.$("[data-testid=run-error]");
    if (err) {
      report.errors.push(`${lang}: ${await err.textContent()}`);
      return false;
    }
    return true;
  });
  report.editedJava = await runOriginal("java", 30_000);
  report.python = await runOriginal("python", 180_000);
  await step("screenshot", () => page.screenshot({ path: shotPath }));
} catch (e) {
  report.errors.push(String(e?.message ?? e));
  try {
    await page?.screenshot({ path: shotPath });
  } catch {}
}
const ok = report.lesson && report.visualize && report.steps > 0 && report.editedJava && report.python && report.errors.length === 0;
writeFileSync(reportPath, JSON.stringify({ ok, ...report }, null, 2));
console.log(JSON.stringify({ ok, ...report }));
await browser?.close().catch(() => {});
process.exit(ok ? 0 : 1);
