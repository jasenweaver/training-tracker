import { test, expect } from "@playwright/test";
test("mobile diary, scaled totals, routine snapshots, profile isolation and offline persistence", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");

  await page.getByRole("button", { name: "More", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "Nutrition" })
    .click();
  await page.getByRole("button", { name: "Log food" }).click();
  await page.getByLabel("Food name").fill("Test yogurt");
  await page.getByLabel("Calories (kcal)", { exact: true }).fill("120");
  await page.getByLabel("Protein (g)", { exact: true }).fill("10");
  await page.getByLabel("Servings eaten").fill("1.5");
  await page.getByRole("button", { name: "Save food" }).click();
  await expect(page.getByText("180 kcal", { exact: true })).toBeVisible();
  await expect(page.getByText("15 g", { exact: true })).toBeVisible();
  await page.goto("./#/Supplements");
  await page.getByRole("button", { name: "Add supplement" }).click();
  await page.getByLabel("Supplement name").fill("Test supplement");
  await page.getByRole("button", { name: "Save routine" }).click();
  await page.getByRole("button", { name: "Taken", exact: true }).click();
  await page.getByRole("button", { name: "Edit log" }).click();
  await page.getByLabel("Actual amount").fill("2");
  await page.getByRole("button", { name: "Save entry" }).click();
  await expect(page.getByText(/Taken · .*2 serving/)).toBeVisible();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText(/Taken · .*2 serving/)).toBeVisible();
  await page.goto("./#/Nutrition");
  await expect(page.getByText("Test yogurt")).toBeVisible();
  await page.goto("./#/Dashboard");
  await page.getByRole("link", { name: "Create profile" }).click();
  await page.getByLabel("Profile name").fill("Second athlete");
  await page.getByRole("button", { name: "Create and switch" }).click();
  await expect(
    page.getByRole("heading", { name: "No program selected" }),
  ).toBeVisible();
  await page.goto("./#/Nutrition");
  await expect(page.getByText("Test yogurt")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Log food" })).toBeVisible();
});
