/**
 * Drives VoidDSA's WebView on a connected Android device or emulator (debug
 * build, so the WebView is debuggable): opens a lesson, steps a visualization,
 * then edits and runs Java and Python (Pyodide inside the Android WebView).
 *
 * Usage: node scripts/android-smoke.mjs [report.json] [screenshot.png]
 */
import { writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { _android as android } from "playwright";

const [reportPath = "android-smoke.json", shotPath = "android-smoke.png"] = process.argv.slice(2);
const PKG = "com.voiddsa.app";
const adb = (...args) => execFileSync("adb", args, { encoding: "utf8" }).trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = Date.now();
const stamp = () => `${((Date.now() - t0) / 1000).toFixed(1)}s`;
const report = { webview: "", lesson: false, visualize: false, steps: 0, editedJava: false, python: false, reattached: 0, console: [], errors: [] };
let page;
let device;

/**
 * Attaches to the app's WebView with a fresh driver connection. Android can
 * destroy and recreate the WebView in the same process; Playwright caches the
 * old target per process, so a new connection is the reliable way back in.
 */
async function attach() {
  if (process.env.SMOKE_URL) {
    // Local check of this script's flow in a phone-sized Chromium.
    const { chromium, devices } = await import("playwright");
    const executablePath = process.env.PW_CHROME_PATH;
    const browser = await chromium.launch(executablePath ? { executablePath, args: ["--no-sandbox"] } : {});
    page = await (await browser.newContext({ ...devices["Pixel 7"] })).newPage();
    await page.goto(process.env.SMOKE_URL);
    page.setDefaultTimeout(30_000);
    return page;
  }
  await device?.close().catch(() => {});
  [device] = await android.devices();
  if (!device) throw new Error("No Android device found (adb devices is empty).");
  const webview = await device.webView({ pkg: PKG }, { timeout: 90_000 });
  page = await webview.page();
  page.setDefaultTimeout(30_000);
  report.console.push(`${stamp()} attached`);
  page.on("console", (m) => m.type() === "error" && report.console.push(`${stamp()} ${m.text().slice(0, 300)}`));
  page.on("pageerror", (e) => report.console.push(`${stamp()} pageerror: ${String(e).slice(0, 300)}`));
  page.on("crash", () => report.console.push(`${stamp()} renderer crashed`));
  page.on("close", () => report.console.push(`${stamp()} page closed`));
  return page;
}

/** Runs a step; if the page went away, re-attaches and retries (twice at most). */
async function step(name, fn) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (e) {
      if (attempt >= 2 || !/closed|crash|Target/i.test(String(e))) throw e;
      report.reattached++;
      report.console.push(`${stamp()} ${name}: ${String(e).split("\n")[0]}; re-attaching`);
      await sleep(3000);
      await attach();
    }
  }
}
try {
  if (!process.env.SMOKE_URL) report.webview = adb("shell", "dumpsys package com.google.android.webview | grep versionName").split("\n")[0].trim();
  if (!process.env.SMOKE_URL) {
    adb("shell", "am", "start", "-W", "-n", `${PKG}/.MainActivity`);
    await sleep(5000);
  }
  await attach();

  await step("lesson", () => page.waitForSelector("[data-testid=lesson] h1"));
  report.lesson = true;
  report.console.push(`${stamp()} lesson shown; idling 15s`);
  await sleep(process.env.SMOKE_URL ? 500 : 15_000);
  report.console.push(`${stamp()} idle done, page closed=${page.isClosed()}`);
  await step("visualize", async () => {
    report.console.push(`${stamp()} clicking visualize`);
    if (await page.$("[data-testid=view-visualize]")) await page.click("[data-testid=view-visualize]");
    // On a phone the panels are tabs; the visualization lives in "Visual".
    const visualTab = await page.$("[role=tab]:text-is('Visual')");
    if (visualTab) await visualTab.click();
    await page.waitForSelector("[data-testid=viz]");
  });
  report.visualize = true;
  const total = async () => Number(((await page.textContent("[data-testid=step-count]")) ?? "").split("/")[1]);
  report.steps = await step("steps", total);

  const runOriginal = async (lang, timeout) => step(lang, async () => {
    await page.click("[role=tab]:has-text('Code')");
    // Leave any edit in progress (unchanged code) before switching language.
    const cancel = await page.$("[data-testid=cancel-edit]");
    if (cancel) await cancel.click();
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
await device?.close().catch(() => {});
process.exit(ok ? 0 : 1);
