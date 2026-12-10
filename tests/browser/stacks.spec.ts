import { test, expect } from "@playwright/test";
test("reviews a suggestion, logs a product and compares named stacks on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("./#/Supplements");
  await page.getByLabel("Training goal").selectOption("Build strength");
  await page.getByLabel("Training program").selectOption("strength");
  await page
    .getByRole("button", { name: "Review creatine monohydrate routine" })
    .click();
  await page.getByLabel("Planned amount").fill("1");
  await page.getByRole("button", { name: "Save routine" }).click();
  await page.getByRole("button", { name: "Taken", exact: true }).click();
  await page.getByRole("button", { name: "Create stack" }).click();
  await page.getByLabel("Stack name").fill("Training days");
  await page.getByLabel("Product name").fill("Creatine monohydrate");
  await page.getByRole("button", { name: "Add product" }).click();
  await page.getByRole("button", { name: "Save stack" }).click();
  await page.goto("./#/Analytics");
  await page.getByRole("link", { name: "Compare stacks" }).click();
  await page.getByLabel("Stack B").selectOption({ label: "Training days" });
  await expect(
    page.getByText("All stack products marked taken on 1 of 28 days."),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.goto("./#/Help");
  await page.getByRole("searchbox").fill("Compare gains");
  await expect(
    page.getByRole("link", { name: "Open Compare stacks" }),
  ).toBeVisible();
});
