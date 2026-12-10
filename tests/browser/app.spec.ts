import { test, expect } from "@playwright/test";
test("personal sessions persist independently, survive offline reload, update analytics", async ({
  page,
  context,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Demo mode" }).click();
  await page
    .getByRole("button", { name: "Start workout", exact: true })
    .click();
  const reps = page.locator('input[aria-label$=" set 1 reps"]').first();
  await reps.fill("10");
  await page.locator('input[aria-label$=" set 1 weight"]').first().fill("100");
  await page.locator('button[aria-label^="Complete "]:visible').first().click();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await expect(reps).toHaveValue("10");
  await page.getByRole("button", { name: "Finish workout" }).click();
  await expect(page.getByText("1 saved sessions")).toBeVisible();
  await page
    .getByRole("link", { name: "Dashboard", exact: true })
    .first()
    .click();
  await page
    .getByRole("button", { name: "Start workout", exact: true })
    .click();
  await reps.fill("8");
  await page.locator('button[aria-label^="Complete "]:visible').first().click();
  await page.getByRole("button", { name: "Finish workout" }).click();
  await expect(page.getByText("2 saved sessions")).toBeVisible();
  await page
    .getByRole("link", { name: "Analytics", exact: true })
    .first()
    .click();
  await expect(page.getByText(/2 workouts · 2 working sets/)).toBeVisible();
});
test("program create, edit and backup validated restore", async ({ page }) => {
  await page.goto("./#/Programs");
  await page.getByRole("button", { name: "Create program" }).click();
  await page.getByLabel("Program name").fill("Test routine");
  await page
    .getByRole("combobox", { name: "Add exercise", exact: true })
    .selectOption("Barbell Bench Press");
  await page.getByRole("button", { name: "Save program" }).click();
  const card = page
    .locator("article")
    .filter({ has: page.getByRole("heading", { name: "Test routine" }) });
  await card.getByRole("button", { name: "Edit", exact: true }).click();
  await page
    .getByLabel("Coach notes / instructions")
    .fill("Keep two reps in reserve");
  await page.getByRole("button", { name: "Save program" }).click();
  await expect(card.getByText(/v2/)).toBeVisible();
  await page.goto("./#/Settings");
  const event = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export backup" }).click();
  const file = await (await event).path();
  await page.getByLabel("Restore backup").setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(page.getByRole("status")).toContainText("Invalid");
  page.once("dialog", (d) => d.accept());
  await page.getByLabel("Restore backup").setInputFiles(file!);
  await expect(page.getByRole("status")).toContainText("Backup restored");
});
test("records recovery, body and cardio; calculates a loaded bar", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Demo mode" }).click();
  for (const [route, start, field, val] of [
    ["Recovery", "Check in", "Sleep hours h", "7.5"],
    ["Body Metrics", "Add entry", "Weight lb", "190"],
    ["Cardio", "Add entry", "Duration min", "30"],
  ]) {
    await page.goto("./#/" + route);
    await page.getByRole("button", { name: start }).click();
    await page.getByLabel(field, { exact: true }).fill(val);
    await page.getByRole("button", { name: "Save entry" }).click();
    await expect(page.getByRole("status")).toContainText("Entry saved");
  }
  await page.goto("./#/Training Tools");
  await page.getByLabel("Weight (lb)", { exact: true }).fill("225");
  await expect(page.getByText("225 lb loaded")).toBeVisible();
});
test("mobile navigation, personal isolation, theme and all routes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("dialog").getByRole("link", { name: "History" }).click();
  await expect(page.getByText(/saved sessions/)).toBeVisible();
  await page.getByRole("button", { name: "Demo mode" }).click();
  await expect(page.getByText("0 saved sessions")).toBeVisible();
  await page.getByRole("button", { name: "Toggle theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  for (const route of [
    "Dashboard",
    "Workout",
    "Programs",
    "Exercises",
    "Analytics",
    "Recovery",
    "Body Metrics",
    "Cardio",
    "History",
    "Training Tools",
    "Coach",
    "Settings",
  ]) {
    await page.goto("./#/" + route);
    await expect(page.locator("main h1")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test("program file transfers between isolated profiles", async ({ page }) => {
  await page.goto("./#/Programs");
  const card = page
    .locator("article")
    .filter({
      has: page.getByRole("heading", {
        name: "Return to Training",
        exact: true,
      }),
    });
  await card.getByRole("button", { name: "Duplicate" }).click();
  await page.getByLabel("Program name").fill("Shared hypertrophy");
  await page.getByRole("button", { name: "Save program" }).click();
  const exported = page.waitForEvent("download");
  await page
    .locator("article")
    .filter({ has: page.getByRole("heading", { name: "Shared hypertrophy" }) })
    .getByRole("button", { name: "Export JSON" })
    .click();
  const file = await (await exported).path();
  await page.getByRole("button", { name: "Demo mode" }).click();
  await expect(
    page.getByRole("heading", { name: "Shared hypertrophy" }),
  ).toHaveCount(0);
  await page.getByLabel("Import program").setInputFiles(file!);
  await page.getByRole("button", { name: "Save program" }).click();
  await expect(
    page.getByRole("heading", { name: "Shared hypertrophy" }),
  ).toBeVisible();
});
test("calendar, historical edit and confirmed deletion", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Calendar", exact: true }).click();
  await expect(page.getByLabel("Month", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "List view" }).click();
  const details = page.getByRole("button", { name: "Details", exact: true });
  const before = await details.count();
  await details.first().click();
  await page.getByRole("button", { name: "Edit workout" }).click();
  await page
    .getByLabel("Workout notes", { exact: true })
    .fill("Historical edit");
  await page.getByRole("button", { name: "Finish workout" }).click();
  await expect(details).toHaveCount(before);
  await details.first().click();
  await expect(page.getByRole("dialog")).toContainText("Historical edit");
  page.once("dialog", (d) => d.dismiss());
  await page.getByRole("button", { name: "Delete workout" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete workout" }).click();
  await expect(details).toHaveCount(before - 1);
});
