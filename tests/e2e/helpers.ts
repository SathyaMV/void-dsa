import { expect, type Page } from "@playwright/test";

/** 1-based line number of the highlighted (executing) line in the editor. */
export async function editorLine(page: Page): Promise<number> {
  return page.locator(".cm-line").evaluateAll((lines) => lines.findIndex((l) => l.classList.contains("cm-exec-line")) + 1);
}

export async function explanationLine(page: Page): Promise<number> {
  const t = await page.locator(".explain__line").textContent();
  return Number(/Line (\d+)/.exec(t ?? "")?.[1]);
}

/** Variables as shown in the inspector: name -> displayed current value. */
export async function inspectorVars(page: Page): Promise<Record<string, string>> {
  return page.locator("[data-testid=variables] tbody tr").evaluateAll((rows) =>
    Object.fromEntries(
      rows.map((r) => [r.querySelector(".vars__name")?.textContent ?? "", r.querySelector(".vars__to")?.textContent ?? ""]),
    ),
  );
}

export async function pointers(page: Page): Promise<Record<string, number>> {
  return page.locator("[data-pointer]").evaluateAll((els) => Object.fromEntries(els.map((e) => [e.getAttribute("data-pointer"), Number(e.getAttribute("data-index"))])));
}

export async function stepCount(page: Page): Promise<{ cur: number; total: number }> {
  const t = (await page.getByTestId("step-count").textContent()) ?? "";
  const [cur, total] = t.split("/").map((x) => Number(x.trim()));
  return { cur: cur ?? 0, total: total ?? 0 };
}

/** Clean start on the Binary Search visualization (the app opens on its lesson). */
export async function fresh(page: Page) {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByTestId("lesson")).toBeVisible();
  await page.getByTestId("view-visualize").click();
  await expect(page.locator(".cm-editor")).toBeVisible();
}

export async function openTopic(page: Page, topicId: string) {
  await page.getByTestId("open-topics").click();
  await page.locator(`[data-topic="${topicId}"]`).first().click();
}
