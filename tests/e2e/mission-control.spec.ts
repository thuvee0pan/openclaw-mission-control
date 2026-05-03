import { test, expect } from "@playwright/test";

test("mission control screens render live fixture data", async ({ page }) => {
  await page.goto("/tasks");
  await expect(page.getByText("Den — live crew view")).toBeVisible();
  await expect(page.getByText("E2E full automation testing and coverage")).toBeVisible();

  await page.goto("/calendar");
  await expect(page.locator("section").filter({ hasText: "Calendar" }).getByText("Morning Brief").first()).toBeVisible();
  await expect(page.locator("section").filter({ hasText: "Calendar" }).getByText("Nightly Memory Consolidation").first()).toBeVisible();

  await page.goto("/projects");
  await expect(page.getByText("Den / Mission Control")).toBeVisible();
  await expect(page.getByText("Content Creator Agent")).toBeVisible();

  await page.goto("/memory");
  await expect(page.getByText("2026-05-03.md")).toBeVisible();
  await page.getByPlaceholder("Search memory by date, path, or content...").fill("Phase 5");
  await expect(page.getByText("Planning Phase 5 end-to-end automation coverage.").first()).toBeVisible();

  await page.goto("/docs");
  await expect(page.getByText("Mission Control is the trust layer for Thuvee's crew.").first()).toBeVisible();

  await page.goto("/office");
  const officeSection = page.locator("section").filter({ hasText: "Ambient crew view" });
  await expect(officeSection.getByText("Sara", { exact: true }).first()).toBeVisible();
  await expect(officeSection.getByText("Pinky", { exact: true }).first()).toBeVisible();
});
