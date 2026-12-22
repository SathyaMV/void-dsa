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
const report = { lesson: false, visualize: false, steps: 0, editedJava: false, python: false, errors: [] };
let page;
try {
  const [device] = await android.devices();
  if (!device) throw new Error("No Android device found (adb devices is empty).");
  await device.shell("am start -n com.voiddsa.app/.MainActivity");
  const webview = await device.webView({ pkg: "com.voiddsa.app" }, { timeout: 90_000 });
  page = await webview.page();
  page.setDefaultTimeout(30_000);

  await page.waitForSelector("[data-testid=lesson] h1");
  report.lesson = true;
  await page.click("[data-testid=view-visualize]");
  await page.waitForSelector("[data-testid=viz]");
  report.visualize = true;
  const total = async () => Number(((await page.textContent("[data-testid=step-count]")) ?? "").split("/")[1]);
  report.steps = await total();

  const runOriginal = async (lang, timeout) => {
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
  };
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
