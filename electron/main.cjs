// VoidDSA Windows shell. Serves the built web app from a custom secure scheme
// (same approach as VoidDraw) so localStorage and fonts behave like a normal site.
const { app, BrowserWindow, Menu, net, protocol, shell } = require("electron");
const path = require("path");
const { pathToFileURL } = require("url");

protocol.registerSchemesAsPrivileged([{ scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

const DIST = path.join(__dirname, "..", "dist");

// `VoidDSA.exe --smoke-test` launches the real packaged app, drives it through a
// lesson and a full visualization, prints a JSON report and exits 0 (pass) or 1.
// The release workflow runs this on the Windows build before publishing it.
const SMOKE = process.argv.includes("--smoke-test");
const argValue = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
// A smoke test always starts from a clean profile, independent of the user's saved progress.
if (SMOKE) app.setPath("userData", require("fs").mkdtempSync(path.join(require("os").tmpdir(), "voiddsa-smoke-")));

async function smokeTest(win) {
  const js = (code) => win.webContents.executeJavaScript(code);
  const waitFor = async (code, ms = 15000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (await js(code)) return true;
      await new Promise((r) => setTimeout(r, 200));
    }
    return false;
  };
  const report = { lesson: false, visualize: false, steps: 0, finished: false, explanation: "", editedJava: false, python: false, errors: [] };
  try {
    report.lesson = await waitFor("!!document.querySelector('[data-testid=lesson] h1')");
    await js("document.querySelector('[data-testid=view-visualize]').click()");
    report.visualize = await waitFor("!!document.querySelector('.cm-editor') && !!document.querySelector('[data-testid=viz]')");
    await js("window.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))");
    report.finished = await waitFor("(document.querySelector('.viz__op')?.textContent || '').includes('return')");
    report.steps = Number(((await js("document.querySelector('[data-testid=step-count]')?.textContent || ''")).split("/")[1] || "0").trim());
    report.explanation = await js("document.querySelector('.explain__title')?.textContent || ''");

    // Code editing: compile and run Java in the worker, then run Python on the bundled Pyodide.
    const selectLang = (l) =>
      js(`(() => { const s = document.querySelector('[data-testid=lang-select]'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, '${l}'); s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    const ranOk = "!document.querySelector('[data-testid=run-status]') && !document.querySelector('[data-testid=run-error]') && Number((document.querySelector('[data-testid=step-count]')?.textContent || '').split('/')[1]) > 0";
    const runOriginal = async (lang, ms) => {
      await selectLang(lang);
      await waitFor("!!document.querySelector('[data-testid=edit-code]')");
      await js("document.querySelector('[data-testid=edit-code]').click()");
      await waitFor("!!document.querySelector('[data-testid=run-code]')");
      await js("document.querySelector('[data-testid=run-code]').click()");
      await new Promise((r) => setTimeout(r, 300));
      const ok = await waitFor(ranOk, ms);
      if (!ok) report.errors.push(`${lang}: ${await js("document.querySelector('[data-testid=run-error]')?.textContent || document.querySelector('[data-testid=run-status]')?.textContent || 'no steps'")}`);
      await js("document.querySelector('[data-testid=cancel-edit]')?.click()");
      return ok;
    };
    report.editedJava = await runOriginal("java", 20000);
    report.python = await runOriginal("python", 90000);
  } catch (err) {
    report.errors.push(String(err));
  }
  const ok = report.lesson && report.visualize && report.finished && report.steps > 0 && report.editedJava && report.python && report.errors.length === 0;
  const json = JSON.stringify({ ok, ...report });
  process.stdout.write(json + "\n");
  const fs = require("fs");
  const reportPath = argValue("smoke-report");
  if (reportPath) fs.writeFileSync(reportPath, json);
  const shotPath = argValue("smoke-shot");
  if (shotPath) {
    win.setSize(1440, 900);
    await new Promise((r) => setTimeout(r, 800));
    fs.writeFileSync(shotPath, (await win.webContents.capturePage()).toPNG());
  }
  app.exit(ok ? 0 : 1);
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    ...(SMOKE ? { paintWhenInitiallyHidden: true } : {}),
    minWidth: 960,
    minHeight: 600,
    title: "VoidDSA",
    icon: path.join(__dirname, "..", "build", "icon.png"),
    backgroundColor: "#0f1218",
    autoHideMenuBar: true,
    show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false },
  });
  win.once("ready-to-show", () => {
    if (!SMOKE) win.show();
  });
  if (SMOKE) {
    win.webContents.on("console-message", (e) => e.level === "error" && process.stdout.write(`console error: ${e.message}\n`));
    win.webContents.once("did-finish-load", () => smokeTest(win));
    setTimeout(() => {
      process.stdout.write('{"ok":false,"errors":["timeout"]}\n');
      app.exit(1);
    }, 150000);
  }
  // External links open in the default browser; the app never navigates away.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (e, url) => {
    if (!url.startsWith("app://")) e.preventDefault();
  });
  win.loadURL("app://void-dsa/index.html");
  return win;
}

if (!SMOKE && !app.requestSingleInstanceLock()) app.quit();
app.on("second-instance", () => {
  const w = BrowserWindow.getAllWindows()[0];
  if (w) {
    if (w.isMinimized()) w.restore();
    w.focus();
  }
});

app.whenReady().then(() => {
  protocol.handle("app", (req) => {
    const { pathname } = new URL(req.url);
    const file = path.normalize(path.join(DIST, decodeURIComponent(pathname)));
    if (!file.startsWith(DIST)) return new Response("Forbidden", { status: 403 });
    return net.fetch(pathToFileURL(file).toString());
  });
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      { label: "File", submenu: [{ role: "quit" }] },
      { label: "View", submenu: [{ role: "reload" }, { role: "togglefullscreen" }, { role: "zoomIn" }, { role: "zoomOut" }, { role: "resetZoom" }, { role: "toggleDevTools" }] },
    ]),
  );
  createWindow();
  app.on("activate", () => BrowserWindow.getAllWindows().length === 0 && createWindow());
});

app.on("window-all-closed", () => app.quit());
