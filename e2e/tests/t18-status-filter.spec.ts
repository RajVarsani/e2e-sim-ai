import { test, expect } from "../fixtures";
import { reset, urls, adminLogin } from "./helpers";

test.describe("Letters", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("T18 Admin filters letters by status and the filter keeps applying as rows update", async ({ page }) => {
    const seed = await fetch(`${urls.api}/test/seed`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        letters: [
          { title: "Draft one", body: "a", recipientEmail: "alice@example.test" },
          { title: "Draft two", body: "b", recipientEmail: "alice@example.test" },
          { title: "Ready one", body: "c", recipientEmail: "alice@example.test", status: "delivered" },
        ],
      }),
    });
    expect(seed.ok).toBe(true);

    await adminLogin(page, "/?forceFail=1");
    const table = page.getByRole("table");
    const filter = page.getByLabel("Status");
    await expect(filter.locator("option")).toHaveText(["All", "draft", "rendering", "delivered", "failed"]);

    await page.getByRole("row").filter({ hasText: "Draft one" }).getByRole("button", { name: "Send" }).click();
    await expect(page.getByRole("row").filter({ hasText: "Draft one" }).getByRole("cell", { name: "failed" })).toBeVisible({ timeout: 15_000 });

    await filter.selectOption("failed");
    await expect(table.getByRole("row").filter({ hasText: "Draft one" })).toBeVisible();
    await expect(table.getByText("Draft two")).toHaveCount(0);
    await expect(table.getByText("Ready one")).toHaveCount(0);

    // a row that becomes failed while the filter is on shows up without touching the filter
    const token = await page.evaluate(() => localStorage.getItem("token"));
    const letters = (await (await fetch(`${urls.api}/letters`, { headers: { Authorization: `Bearer ${token}` } })).json()) as { id: number; title: string }[];
    const two = letters.find((l) => l.title === "Draft two")!;
    const pub = await fetch(`${urls.api}/letters/${two.id}/publish?forceFail=1`, { method: "POST", headers: { Authorization: `Bearer ${token}` } });
    expect(pub.ok).toBe(true);
    await expect(table.getByText("Draft two")).toBeVisible({ timeout: 15_000 });

    await filter.selectOption("draft");
    await expect(page.getByText("No letters with this status.")).toBeVisible();

    await filter.selectOption("delivered");
    await expect(table.getByText("Ready one")).toBeVisible();
    await expect(table.getByText("Draft one")).toHaveCount(0);

    await filter.selectOption("All");
    for (const t of ["Draft one", "Draft two", "Ready one"]) await expect(table.getByText(t)).toBeVisible();
  });
});
