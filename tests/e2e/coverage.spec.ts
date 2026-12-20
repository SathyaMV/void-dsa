import { expect, test } from "@playwright/test";
import { CATEGORIES, TOPICS } from "../../src/content/topics";

/** Every lesson opens with all its sections, and every approach runs to its final step without errors. */
test("every topic's lesson and every approach's visualization work", async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  const topicIds = [...new Set(CATEGORIES.flatMap((c) => c.topics))];
  for (const id of topicIds) {
    await page.getByTestId("open-topics").click();
    await page.locator(`[data-topic="${id}"]`).first().click();
    const lesson = page.getByTestId("lesson");
    await expect(lesson.locator("h1")).toHaveText(TOPICS[id]!.title);
    for (const section of ["Concept", "Real-world analogy", "How it works", "Common mistakes", "Practice problems"]) await expect(lesson).toContainText(section);
  }

  // Visualize every approach of every problem (through the lessons' links) and jump to the end.
  const seen = new Set<string>();
  for (const id of topicIds) {
    await page.getByTestId("open-topics").click();
    await page.locator(`[data-topic="${id}"]`).first().click();
    const links = await page.locator(".lesson__link").evaluateAll((els) => els.map((e) => e.getAttribute("data-link") ?? ""));
    for (const link of links) {
      if (seen.has(link)) continue;
      seen.add(link);
      await page.locator(`[data-link="${link}"]`).click();
      await expect(page.getByTestId("approach-select")).toHaveValue(link.split("/")[1]!);
      if (await page.locator(".viz--blocked").count()) await page.locator(".input-editor__blocked button").click();
      await page.keyboard.press("End");
      await expect(page.locator(".explain__title")).not.toBeEmpty();
      await expect(page.locator(".viz__op")).toContainText("return");
      await page.getByTestId("view-learn").click();
    }
  }
  expect(new Set([...seen].map((l) => l.split("/")[0])).size).toBe(22);
  expect(seen.size).toBe(49);
  expect(errors).toEqual([]);
});

test("the lesson's visual moment opens in the visualizer at the same step", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const caption = await page.locator(".lesson__preview + .lesson__caption strong").textContent();
  const stepText = (await page.locator(".lesson__section").filter({ hasText: "Visual explanation" }).locator("p.muted").textContent()) ?? "";
  const step = Number(/step (\d+)/.exec(stepText)?.[1]);
  await page.getByRole("button", { name: "Open this moment in the visualizer" }).click();
  await expect(page.locator(".explain__title")).toHaveText((caption ?? "").replace(/\.$/, ""));
  await expect(page.getByTestId("step-count")).toContainText(`${step} /`);
});

test("comparison card measures every approach on the current input", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByTestId("open-topics").click();
  await page.locator('[data-topic="merge-sort"]').first().click();
  await page.getByTestId("view-visualize").click();
  await page.locator("summary", { hasText: "Compare approaches" }).click();
  const rows = page.getByTestId("compare").locator("tbody tr");
  await expect(rows).toHaveCount(5);
  await expect(rows.first()).toContainText("comparisons");
  await page.locator("summary", { hasText: "Complexity" }).click();
  await page.getByTestId("show-growth").click();
  await expect(page.locator(".chart__key")).toHaveCount(5);
});
