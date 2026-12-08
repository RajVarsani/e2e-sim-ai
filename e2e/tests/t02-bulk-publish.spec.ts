import { test, expect } from "../fixtures";
import { reset, urls, adminLogin } from "./helpers";

test.describe("Letters", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("T02 Bulk publish selected draft letters", async ({ page }) => {
    const seed = await fetch(`${urls.api}/test/seed`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        letters: [
          { title: "Bulk A", body: "a", recipientEmail: "alice@example.test" },
          { title: "Bulk B", body: "b", recipientEmail: "alice@example.test" },
          { title: "Bulk C", body: "c", recipientEmail: "bob@example.test" },
          { title: "Already ready", body: "d", recipientEmail: "alice@example.test", status: "ready" },
        ],
      }),
    });
    expect(seed.ok).toBe(true);

    await adminLogin(page);
    const publishSelected = page.getByRole("button", { name: "Publish selected" });
    await expect(publishSelected).toBeDisabled();

    // published rows have no checkbox
    await expect(page.getByRole("checkbox", { name: "Select Already ready" })).toHaveCount(0);

    await page.getByRole("checkbox", { name: "Select Bulk A" }).check();
    await page.getByRole("checkbox", { name: "Select Bulk C" }).check();
    await expect(publishSelected).toBeEnabled();
    await publishSelected.click();

    await expect(page.getByRole("status")).toHaveText("Published 2 letters");
    await expect(publishSelected).toBeDisabled();
    await expect(page.getByRole("checkbox", { name: "Select Bulk A" })).toHaveCount(0);

    const rowB = page.locator("tr").filter({ hasText: "Bulk B" });
    await expect(rowB).toContainText(/draft/i);
    for (const t of ["Bulk A", "Bulk C"]) {
      const row = page.locator("tr").filter({ hasText: t });
      await expect(row).toContainText(/delivered/i, { timeout: 15_000 });
    }
    await expect(rowB).toContainText(/draft/i);
  });
});
