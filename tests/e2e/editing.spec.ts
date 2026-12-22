import { expect, test, type Page } from "@playwright/test";
import { fresh, pointers, stepCount } from "./helpers";

/** Replaces everything in the code editor (while editing). */
async function typeCode(page: Page, code: string) {
  await page.locator(".cm-content").click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Delete");
  await page.keyboard.insertText(code);
}

const JS_LINEAR = `function binarySearch(arr, target) {
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] === target) {
      return i;
    }
  }
  return -1;
}`;

test("edit, run, save and reset JavaScript code", async ({ page }) => {
  await fresh(page);
  await expect(page.getByTestId("code-origin")).toHaveText("Original code");
  await page.getByTestId("edit-code").click();
  await expect(page.getByTestId("code-origin")).toHaveText("Editing");
  await typeCode(page, JS_LINEAR);
  await expect(page.getByTestId("code-origin")).toHaveText("Editing · unsaved");
  await page.getByTestId("run-code").click();
  await expect(page.getByTestId("viz")).toBeVisible();
  const { total } = await stepCount(page);
  expect(total).toBeGreaterThan(10);
  // Auto-visualization: the array with the loop index as a pointer.
  await expect(page.getByTestId("array-arr")).toBeVisible();
  await page.getByTestId("next").click();
  await page.getByTestId("next").click();
  await expect.poll(() => pointers(page)).toMatchObject({ i: 1 });
  await expect(page.getByTestId("explanation")).toContainText("Line");

  await page.getByTestId("save-code").click();
  await expect(page.getByTestId("code-origin")).toHaveText("Your edited code");
  await page.reload();
  await expect(page.getByTestId("code-origin")).toHaveText("Your edited code");
  await expect(page.locator(".cm-content")).toContainText("for (let i = 0; i < arr.length; i++)");
  await expect.poll(async () => (await stepCount(page)).total).toBeGreaterThan(10);

  page.once("dialog", (d) => d.accept());
  await page.getByTestId("reset-code").click();
  await expect(page.getByTestId("code-origin")).toHaveText("Original code");
  await expect(page.locator(".cm-content")).toContainText("Math.floor");
});

test("Java compile errors point at the line", async ({ page }) => {
  await fresh(page);
  await page.getByTestId("lang-select").selectOption("java");
  await page.getByTestId("edit-code").click();
  await typeCode(page, `public class BinarySearch {
    public static int binarySearch(int[] arr, int target) {
        int left = 0
        return left;
    }
}`);
  await page.getByTestId("run-code").click();
  const err = page.getByTestId("run-error").first();
  await expect(err).toContainText("Syntax error");
  await expect(err).toContainText("';' expected");
  await expect(err).toContainText("Line 3");
  await expect(page.locator(".cm-error-line")).toHaveCount(1);
});

test("Java runtime exceptions stop at the failing step", async ({ page }) => {
  await fresh(page);
  await page.getByTestId("lang-select").selectOption("java");
  await page.getByTestId("edit-code").click();
  await typeCode(page, `public class BinarySearch {
    public static int binarySearch(int[] arr, int target) {
        for (int i = 0; i <= arr.length; i++) {
            if (arr[i] == 99) {
                return i;
            }
        }
        return -1;
    }
}`);
  await page.getByTestId("run-code").click();
  await expect(page.getByTestId("run-error").first()).toContainText("ArrayIndexOutOfBoundsException");
  await expect(page.getByTestId("run-error").first()).toContainText("Index 10 out of bounds for length 10");
  const { cur, total } = await stepCount(page);
  expect(cur).toBe(total);
});

test("an infinite loop is stopped", async ({ page }) => {
  await fresh(page);
  await page.getByTestId("edit-code").click();
  await typeCode(page, `function binarySearch(arr, target) {
  let i = 0;
  while (i < 10) {
    target++;
  }
  return i;
}`);
  await page.getByTestId("run-code").click();
  await expect(page.getByTestId("run-error").first()).toContainText("too many steps");
});

test("Python runs on CPython with output", async ({ page }) => {
  test.setTimeout(90_000);
  await fresh(page);
  await page.getByTestId("lang-select").selectOption("python");
  await page.getByTestId("edit-code").click();
  await typeCode(page, `def binary_search(arr, target):
    lo, hi = 0, len(arr) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        print("checking", mid)
        if arr[mid] == target:
            return mid
        if arr[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
`);
  await page.getByTestId("run-code").click();
  await expect.poll(async () => (await stepCount(page)).total, { timeout: 60_000 }).toBeGreaterThan(5);
  await page.getByRole("tab", { name: "Output" }).click();
  await page.keyboard.press("End");
  await expect(page.getByTestId("output")).toContainText("checking 4");
  await expect(page.getByTestId("viz")).toContainText("returns");
});

test("save as a new approach and run tests", async ({ page }) => {
  await fresh(page);
  await page.getByTestId("edit-code").click();
  await typeCode(page, JS_LINEAR);
  await page.getByTestId("code-menu").click();
  await page.getByTestId("save-as-new").click();
  await page.getByTestId("approach-name").fill("Linear scan");
  await page.getByTestId("approach-name-save").click();
  await expect(page.getByTestId("approach-select")).toHaveValue(/^my-/);
  await expect(page.getByTestId("code-origin")).toHaveText("Your approach");
  await page.getByTestId("tests-card").locator("summary").click();
  await page.getByTestId("run-tests").click();
  await expect(page.getByTestId("tests-summary")).toContainText("tests passed");
  await expect(page.getByTestId("tests-summary")).toContainText("All");

  // A wrong version fails, and the failing input can be visualized.
  await page.getByTestId("edit-code").click();
  await typeCode(page, JS_LINEAR.replace("return i;", "return i + 1;"));
  await page.getByTestId("run-tests").click();
  await expect(page.getByTestId("tests-summary")).toContainText("of");
  await expect(page.getByTestId("tests-failure")).toContainText("Expected");
});
