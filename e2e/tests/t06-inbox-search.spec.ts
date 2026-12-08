import { test, expect } from "../fixtures";
import { reset, urls, portalLogin } from "./helpers";

test.describe("Portal inbox search", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("T06 Search filters inbox rows by title, case-insensitive", async ({ page }) => {
    const seed = await fetch(`${urls.api}/test/seed`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        letters: [
          { title: "Quarterly Report", body: "q", recipientEmail: "alice@example.test", status: "ready" },
          { title: "Welcome Pack", body: "w", recipientEmail: "alice@example.test", status: "ready" },
          { title: "Annual report", body: "a", recipientEmail: "alice@example.test", status: "ready" },
        ],
      }),
    });
    expect(seed.ok).toBe(true);

    await portalLogin(page, "alice");
    const rows = page.getByRole("row").filter({ has: page.getByRole("link") });
    await expect(rows).toHaveCount(3);

    const search = page.getByLabel("Search letters");
    await search.pressSequentially("REPORT");
    await expect(rows).toHaveCount(2);
    await expect(page.getByRole("link", { name: "Welcome Pack" })).toHaveCount(0);

    await search.fill("zzz");
    await expect(page.getByRole("cell", { name: "No letters match your search." })).toBeVisible();
    await expect(rows).toHaveCount(0);

    await search.clear();
    await expect(rows).toHaveCount(3);
    await expect(page.getByText("No letters match your search.")).toHaveCount(0);
  });
});
