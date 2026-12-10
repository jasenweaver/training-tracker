import { test, expect } from "@playwright/test";
test("guide walks a phone user from demo to personal and works offline", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  const dashboardGuide = page
    .getByRole("main")
    .getByRole("link", { name: "User guide", exact: true });
  await expect(dashboardGuide).toBeInViewport();
  await dashboardGuide.click();
  await expect(
    page.getByRole("heading", { name: "Help & user guide" }),
  ).toBeVisible();
  await page
    .getByRole("navigation", { name: "Mobile navigation" })
    .getByRole("link", { name: "Dashboard" })
    .click();
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "User guide", exact: true })
    .click();
  const guide = page.locator("main");
  await expect(
    guide.getByRole("heading", { name: "Help & user guide" }),
  ).toBeVisible();
  await guide.getByRole("link", { name: "Open Settings" }).click();
  await page.getByRole("button", { name: "Use personal profile" }).click();
  await expect(
    page.getByRole("button", { name: "Personal profile" }),
  ).toBeVisible();
  await page
    .getByRole("banner")
    .getByRole("link", { name: "User guide" })
    .click();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  const search = page.getByRole("searchbox", { name: "Search the user guide" });
  await search.fill("from scratch");
  await expect(
    guide.getByText("Create a program from scratch", { exact: true }),
  ).toBeVisible();
  await guide.getByRole("link", { name: "Open Programs" }).click();
  await expect(
    page.getByRole("button", { name: "Create program" }),
  ).toBeVisible();
  await page
    .getByRole("banner")
    .getByRole("link", { name: "User guide" })
    .click();
  await search.fill("discard draft");
  await expect(
    guide.getByText("Delete the right thing or recover a mistake"),
  ).toBeVisible();
  await search.fill("no-matching-subject");
  await expect(guide.getByText("0 matching topics")).toBeVisible();
  await guide.getByRole("button", { name: "Clear search" }).click();
  await expect(
    guide.getByText("Back up, move devices, and install on iPhone"),
  ).toBeVisible();
});
