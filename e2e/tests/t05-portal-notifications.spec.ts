import { test, expect } from "../fixtures";
import { reset, urls, portalLogin } from "./helpers";

test.describe("Portal notifications", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("T05 Unread ready letters show a New badge and a count that drops once opened", async ({ page }) => {
    const seed = await fetch(`${urls.api}/test/seed`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ letters: [
        { title: "First notice", body: "One", recipientEmail: "alice@example.test", status: "ready" },
        { title: "Second notice", body: "Two", recipientEmail: "alice@example.test", status: "ready" },
        { title: "Draft notice", body: "Three", recipientEmail: "alice@example.test", status: "draft" },
      ] }),
    });
    expect(seed.status).toBe(201);
    await portalLogin(page, "alice");
    await expect(page.getByText("Notifications (2)")).toBeVisible();
    const first = page.getByRole("row").filter({ hasText: "First notice" });
    const second = page.getByRole("row").filter({ hasText: "Second notice" });
    await expect(first.getByText("New", { exact: true })).toBeVisible();
    await expect(second.getByText("New", { exact: true })).toBeVisible();

    await page.getByRole("link", { name: "First notice" }).click();
    await expect(page.getByRole("article", { name: "Letter content" })).toHaveText("One");
    await page.getByRole("link", { name: "Back to inbox" }).click();

    await expect(page.getByText("Notifications (1)")).toBeVisible();
    await expect(first.getByText("New", { exact: true })).toHaveCount(0);
    await expect(second.getByText("New", { exact: true })).toBeVisible();
  });
});
