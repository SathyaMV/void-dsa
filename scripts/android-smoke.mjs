/**
 * Drives VoidDSA's WebView on a connected Android device or emulator (debug
 * build, so the WebView is debuggable): opens a lesson, steps a visualization,
 * then edits and runs Java and Python (Pyodide inside the Android WebView).
 *
 * Usage: node scripts/android-smoke.mjs [report.json] [screenshot.png]
 */
import { writeFileSync } from "node:fs";
import { _android as android } from "playwright";

const [reportPath = "android-smoke.json", shotPath = "android-smoke.png"] = process.argv.slice(2);
const report = { webview: "", lesson: false, visualize: false, steps: 0, editedJava: false, python: false, console: [], errors: [] };
let page;
let device;
/** (Re)attaches to the app's WebView page; Android can recreate the target. */
async function attach() {
  const webview = await device.webView({ pkg: "com.voiddsa.app" }, { timeout: 90_000 });
  page = await webview.page();
  page.setDefaultTimeout(30_000);
  page.on("console", (m) => m.type() === "error" && report.console.push(m.text().slice(0, 300)));
  page.on("pageerror", (e) => report.console.push(`pageerror: ${String(e).slice(0, 300)}`));
  page.on("crash", () => report.console.push("renderer crashed"));
  return page;
}
/** Runs a step; if the page went away, re-attaches once and retries. */
async function step(name, fn) {
  try {
    return await fn();
  } catch (e) {
    if (!/closed|crash|Target/i.test(String(e))) throw e;
    report.console.push(`${name}: ${String(e).split("\n")[0]}; re-attaching`);
    await attach();
    return await fn();
  }
}
try {
  [device] = await android.devices();
  if (!device) throw new Error("No Android device found (adb devices is empty).");
  report.webview = (await device.shell("dumpsys package com.google.android.webview | grep versionName")).toString().trim();
  await device.shell("am start -n com.voiddsa.app/.MainActivity");
  await attach();

  await step("lesson", () => page.waitForSelector("[data-testid=lesson] h1"));
  report.lesson = true;
  await step("visualize", async () => {
    if (await page.$("[data-testid=view-visualize]")) await page.click("[data-testid=view-visualize]");
    await page.waitForSelector("[data-testid=viz]");
  });
  report.visualize = true;
  const total = async () => Number(((await page.textContent("[data-testid=step-count]")) ?? "").split("/")[1]);
  report.steps = await total();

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
  await page.screenshot({ path: shotPath });
} catch (e) {
  report.errors.push(String(e?.message ?? e));
  try {
    await page?.screenshot({ path: shotPath });
  } catch {}
}
const ok = report.lesson && report.visualize && report.steps > 0 && report.editedJava && report.python && report.errors.length === 0;
writeFileSync(reportPath, JSON.stringify({ ok, ...report }, null, 2));
console.log(JSON.stringify({ ok, ...report }));
process.exit(ok ? 0 : 1);
