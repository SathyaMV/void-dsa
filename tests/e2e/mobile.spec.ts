import { expect, test } from "@playwright/test";
import { editorLine, explanationLine, fresh, stepCount } from "./helpers";

test.beforeEach(async ({ page }) => fresh(page));

test("phone: tabs, touch controls and the explanation dock", async ({ page }) => {
  await expect(page.getByRole("tab", { name: "Code", exact: true })).toHaveAttribute("aria-selected", "true");
  await page.getByTestId("next").tap();
  await page.getByTestId("next").tap();
  expect(await editorLine(page)).toBe(await explanationLine(page));
  await page.getByRole("tab", { name: "Visual", exact: true }).tap();
  await expect(page.getByTestId("array-arr")).toBeVisible();
  await expect(page.locator("[data-pointer=right]")).toHaveAttribute("data-index", "9");
  await page.getByRole("tab", { name: "State", exact: true }).tap();
  await expect(page.getByTestId("variables")).toContainText("right");
  expect((await stepCount(page)).cur).toBe(3);
  // Collapse and expand the explanation.
  await page.locator(".explain__head").tap();
  await expect(page.locator(".explain__what")).toBeHidden();
  await page.locator(".explain__head").tap();
  await expect(page.locator(".explain__what")).toBeVisible();
});

test("phone: tapping a code line runs to it", async ({ page }) => {
  await page.locator(".cm-line").nth(4).tap(); // while (left <= right)
  await expect(page.locator(".explain__title")).toHaveText("Is there anything left to search?");
});

test("phone landscape: split view shows code and visualization together", async ({ page }) => {
  await page.setViewportSize({ width: 915, height: 412 });
  await expect(page.locator(".landscape")).toBeVisible();
  await expect(page.locator(".cm-editor")).toBeVisible();
  await expect(page.getByTestId("array-arr")).toBeVisible();
  await page.getByRole("button", { name: "Split screen" }).tap();
  await expect(page.getByRole("tab", { name: "Visual", exact: true })).toBeVisible();
});
