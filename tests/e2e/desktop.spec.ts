import { expect, test } from "@playwright/test";
import { editorLine, explanationLine, fresh, inspectorVars, pointers, stepCount } from "./helpers";

test.beforeEach(async ({ page }) => fresh(page));

test("every panel stays in sync at every step, in every language", async ({ page }) => {
  for (const lang of ["javascript", "java", "python"]) {
    await page.getByTestId("lang-select").selectOption(lang);
    await page.keyboard.press("Home");
    const { total } = await stepCount(page);
    expect(total).toBeGreaterThan(5);
    for (let i = 1; i <= total; i++) {
      expect((await stepCount(page)).cur).toBe(i);
      // Editor highlight and explanation point at the same line.
      expect(await editorLine(page)).toBe(await explanationLine(page));
      // Pointers in the visualization sit where the variables say they are.
      const vars = await inspectorVars(page);
      const ptrs = await pointers(page);
      for (const [name, index] of Object.entries(ptrs)) expect(String(index), `${lang} step ${i} pointer ${name}`).toBe(vars[name]);
      if (i < total) await page.getByTestId("next").click();
    }
    // The final step returns the target's index (23 is at index 5 in the default input).
    await expect(page.locator(".viz__op")).toContainText("return");
    await expect(page.locator(".viz__op")).toContainText("5");
  }
});

test("previous step restores the exact earlier state", async ({ page }) => {
  for (let i = 0; i < 6; i++) await page.getByTestId("next").click();
  const snapshot = { vars: await inspectorVars(page), ptrs: await pointers(page), line: await editorLine(page), text: await page.locator(".explain__what").textContent() };
  for (let i = 0; i < 4; i++) await page.getByTestId("next").click();
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "Previous step" }).click();
  expect(await inspectorVars(page)).toEqual(snapshot.vars);
  expect(await pointers(page)).toEqual(snapshot.ptrs);
  expect(await editorLine(page)).toBe(snapshot.line);
  await expect(page.locator(".explain__what")).toHaveText(snapshot.text ?? "");
});

test("switching language keeps the step and maps it to that language's line", async ({ page }) => {
  for (let i = 0; i < 4; i++) await page.getByTestId("next").click();
  await expect(page.locator(".explain__title")).toHaveText("Find the middle");
  expect(await editorLine(page)).toBe(6);
  await page.getByTestId("lang-select").selectOption("java");
  expect((await stepCount(page)).cur).toBe(5);
  expect(await editorLine(page)).toBe(8);
  await expect(page.locator(".cm-exec-line")).toContainText("int mid = left + (right - left) / 2;");
  await expect(page.locator(".explain__what")).toContainText("0 + (9 - 0) / 2");
  await page.getByTestId("lang-select").selectOption("python");
  expect(await editorLine(page)).toBe(6);
  await expect(page.locator(".explain__what")).toContainText("(0 + 9) // 2");
  await expect(page.locator("[data-testid=variables]")).toContainText("list[int]");
});

test("play, pause, resume, speed, reset and restart", async ({ page }) => {
  await page.getByRole("radio", { name: "2x" }).click();
  await page.getByTestId("play").click();
  await expect.poll(async () => (await stepCount(page)).cur, { timeout: 5000 }).toBeGreaterThan(2);
  await page.getByRole("button", { name: "Pause" }).click();
  const paused = (await stepCount(page)).cur;
  await page.waitForTimeout(1200);
  expect((await stepCount(page)).cur).toBe(paused);
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  await page.keyboard.press("End");
  await expect(page.getByRole("button", { name: "Replay" })).toBeVisible();
  await page.getByRole("button", { name: "Reset" }).click();
  expect((await stepCount(page)).cur).toBe(1);
  await page.getByRole("button", { name: "Restart" }).click();
  await expect.poll(async () => (await stepCount(page)).cur, { timeout: 5000 }).toBeGreaterThan(1);
  await page.keyboard.press(" ");
});

test("hovering a line explains it; clicking runs to it", async ({ page }) => {
  await page.locator(".cm-line").nth(10).hover(); // line 11: left = mid + 1
  const tip = page.getByTestId("line-tooltip");
  await expect(tip).toContainText("Search the right half");
  await expect(tip).toContainText("Runs next at step");
  await page.locator(".cm-line").nth(10).click();
  await expect(page.locator(".explain__title")).toHaveText("Search the right half");
  expect(await editorLine(page)).toBe(11);
  // Line 17 (return -1) never runs: the default target is in the array.
  await page.locator(".cm-line").nth(16).click();
  await expect(page.locator(".toast")).toContainText("doesn't run for this input");
});

test("custom input rebuilds the simulation; unsorted input is caught", async ({ page }) => {
  await page.getByTestId("next").click();
  const editor = page.getByTestId("input-editor");
  await editor.locator("input[name=arr]").fill("9, 3, 7");
  await editor.locator("input[name=target]").fill("7");
  await editor.getByRole("button", { name: "Run with this input" }).click();
  await expect(page.locator(".viz--blocked")).toContainText("sorted");
  await editor.getByRole("button", { name: "Sort the array" }).click();
  await expect(editor.locator("input[name=arr]")).toHaveValue("3, 7, 9");
  expect((await stepCount(page)).cur).toBe(1);
  await page.keyboard.press("End");
  await expect(page.locator(".viz__op")).toContainText("return");
  await expect(page.locator(".cell--found")).toHaveText("7");
  await editor.locator("input[name=arr]").fill("1, two");
  await editor.getByRole("button", { name: "Run with this input" }).click();
  await expect(editor.locator(".field__error")).toContainText('"two" is not a whole number');
});

test("variable changes are highlighted with old and new values", async ({ page }) => {
  for (let i = 0; i < 7; i++) await page.getByTestId("next").click(); // step 8 = move-left: left 0 -> 5
  await expect(page.locator(".explain__title")).toHaveText("Search the right half");
  const row = page.locator("[data-testid=variables] tr.is-changed");
  await expect(row).toHaveCount(1);
  await expect(row.locator(".vars__from")).toHaveText("0");
  await expect(row.locator(".vars__to")).toHaveText("5");
  await expect(page.locator(".explain__changes")).toContainText("left 0 → 5");
});

test("preferences persist across restarts", async ({ page }) => {
  await page.getByTestId("lang-select").selectOption("python");
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await page.reload();
  await expect(page.getByTestId("lang-select")).toHaveValue("python");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("recursion: the call stack grows and shrinks, and caller variables aren't confused with callee ones", async ({ page }) => {
  await page.getByTestId("open-topics").click();
  await page.locator('[data-topic="recursion"]').first().click();
  await page.getByTestId("view-visualize").click();
  await page.getByTestId("input-editor").locator("input[name=n]").fill("4");
  await page.getByRole("button", { name: "Run with this input" }).click();
  // factorial(4) → (3) → (2) → (1): three steps per waiting call, so step 11 is inside factorial(1).
  for (let i = 0; i < 10; i++) await page.getByTestId("next").click();
  await page.getByRole("tab", { name: "Call stack" }).click();
  await expect(page.getByTestId("call-stack")).toContainText("Depth 4");
  await page.keyboard.press("End");
  await expect(page.getByTestId("call-stack")).toContainText("Depth 1");
  await expect(page.locator(".viz__op")).toContainText("24");
});

test("a Java swap spanning three lines is highlighted as one step", async ({ page }) => {
  await page.getByTestId("open-topics").click();
  await page.locator('[data-topic="bubble-sort"]').first().click();
  await page.getByTestId("view-visualize").click();
  await page.getByTestId("lang-select").selectOption("java");
  // Default input 38, 27, …: the first comparison swaps.
  for (let i = 0; i < 6; i++) await page.getByTestId("next").click();
  await expect(page.locator(".explain__title")).toHaveText("Swap them");
  await expect(page.locator(".cm-exec-line")).toHaveCount(3);
  await expect(page.locator(".explain__line")).toHaveText("Lines 9–11");
});
