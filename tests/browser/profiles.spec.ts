import { test, expect } from "@playwright/test";
test("three local athletes have independent data and drafts across rename, reload and removal", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./#/Settings");
  const row = (name: string) =>
    page
      .locator(".listrow")
      .filter({ has: page.getByText(name, { exact: true }) });
  await page.getByRole("button", { name: "Use personal profile" }).click();
  await page.goto("./#/Workout");
  await page.getByRole("button", { name: "Start workout" }).click();
  await page
    .getByRole("textbox", { name: "Workout notes", exact: true })
    .fill("Existing personal workout");
  await page.goto("./#/Settings");
  await row("Personal profile").getByRole("button", { name: "Manage" }).click();
  await page.getByLabel("Profile name", { exact: true }).fill("Athlete A");
  await page.getByRole("button", { name: "Save name" }).click();
  for (const name of ["Athlete B", "Athlete C"]) {
    await page
      .getByRole("button", { name: "Create profile", exact: true })
      .click();
    await page.getByLabel("Profile name", { exact: true }).fill(name);
    await page.getByRole("button", { name: "Create and switch" }).click();
    await expect(row(name)).toContainText("Active profile");
    await page.goto("./#/Workout");
    await expect(
      page.getByRole("button", { name: "Start workout" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Start workout" }).click();
    await page
      .getByRole("textbox", { name: "Workout notes", exact: true })
      .fill(name + " draft");
    await page.goto("./#/Settings");
  }
  await page
    .getByRole("button", { name: "Create profile", exact: true })
    .click();
  await page.getByLabel("Profile name", { exact: true }).fill("athlete b");
  await page.getByRole("button", { name: "Create and switch" }).click();
  await expect(page.getByRole("alert")).toContainText("already in use");
  await page.getByRole("button", { name: "Close dialog" }).click();
  await row("Athlete A")
    .getByRole("button", { name: "Switch profile" })
    .click();
  await page.goto("./#/Workout");
  await page.reload();
  await expect(
    page.getByRole("textbox", { name: "Workout notes", exact: true }),
  ).toHaveValue("Existing personal workout");
  await page.goto("./#/Settings");
  await row("Athlete B")
    .getByRole("button", { name: "Switch profile" })
    .click();
  await page.goto("./#/Workout");
  await expect(
    page.getByRole("textbox", { name: "Workout notes", exact: true }),
  ).toHaveValue("Athlete B draft");
  await page.goto("./#/Settings");
  await row("Athlete B").getByRole("button", { name: "Manage" }).click();
  page.once("dialog", (d) => d.accept());
  await page
    .getByRole("button", { name: "Delete profile", exact: true })
    .click();
  await expect(row("Athlete B")).toHaveCount(0);
  await expect(row("Athlete A")).toContainText("Active profile");
  await row("Athlete C")
    .getByRole("button", { name: "Switch profile" })
    .click();
  await page.goto("./#/Workout");
  await expect(
    page.getByRole("textbox", { name: "Workout notes", exact: true }),
  ).toHaveValue("Athlete C draft");
});
