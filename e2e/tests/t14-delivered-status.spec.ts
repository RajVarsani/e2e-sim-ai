import { test, expect } from "../fixtures";
import { reset, urls, portalLogin, adminLogin } from "./helpers";

async function seed(status: string) {
  const r = await fetch(`${urls.api}/test/seed`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ letters: [{ title: `Seeded ${status}`, body: "Seeded body", recipientEmail: "alice@example.test", status }] }),
  });
  expect(r.status).toBe(201);
}

test.describe("Letters", () => {
  test.beforeEach(async () => {
    await reset();
  });

  for (const status of ["delivered", "ready"]) {
    test(`T14 /test/seed status "${status}" yields a delivered, openable letter`, async ({ page, browser }) => {
      await seed(status);
      await adminLogin(page);
      const row = page.getByRole("row").filter({ hasText: `Seeded ${status}` });
      await expect(row.getByRole("cell", { name: "delivered", exact: true })).toBeVisible();
      await expect(row.getByRole("cell", { name: "ready", exact: true })).toHaveCount(0);

      const alice = await browser.newContext();
      try {
        const p = await alice.newPage();
        await portalLogin(p, "alice");
        const inboxRow = p.getByRole("row").filter({ hasText: `Seeded ${status}` });
        await expect(inboxRow.getByText("delivered", { exact: true })).toBeVisible();
        await p.getByRole("link", { name: `Seeded ${status}` }).click();
        await expect(p.getByRole("article", { name: "Letter content" })).toHaveText("Seeded body");
      } finally {
        await alice.close();
      }
    });
  }
});
