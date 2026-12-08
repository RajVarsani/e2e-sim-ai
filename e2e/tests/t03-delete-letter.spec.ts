import { test, expect } from "../fixtures";
import { reset, adminLogin, portalLogin, createLetter, newSession, urls } from "./helpers";

test.describe("Letters", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("T03 Admin deletes a letter; Keep cancels; recipient loses it", async ({ page, browser }) => {
    const title = "Delete me";
    await adminLogin(page);
    await createLetter(page, title, "Body to delete", "Alice");
    const row = page.getByRole("row").filter({ hasText: title });
    await expect(row).toBeVisible();
    await row.getByRole("button", { name: "Send" }).click();
    await expect(row.getByRole("cell", { name: "delivered" })).toBeVisible({ timeout: 15_000 });

    const alice = await newSession(browser);
    let letterId: string;
    try {
      await portalLogin(alice.page, "alice");
      await alice.page.getByRole("link", { name: title }).click();
      letterId = new URL(alice.page.url()).pathname.split("/").pop()!;
      await alice.page.goto(urls.portal);
      await expect(alice.page.getByRole("link", { name: title })).toBeVisible();

      // Keep restores the normal actions
      await row.getByRole("button", { name: "Delete" }).click();
      await expect(row.getByText("Delete this letter?")).toBeVisible();
      await expect(row.getByRole("button", { name: "Duplicate" })).toHaveCount(0);
      await row.getByRole("button", { name: "Keep" }).click();
      await expect(row.getByText("Delete this letter?")).toHaveCount(0);
      await expect(row.getByRole("button", { name: "Duplicate" })).toBeVisible();
      await expect(row).toBeVisible();

      // Confirm removes the row
      await row.getByRole("button", { name: "Delete" }).click();
      await row.getByRole("button", { name: "Confirm delete" }).click();
      await expect(page.getByRole("row").filter({ hasText: title })).toHaveCount(0);

      // Gone from the recipient's inbox and its URL shows not found
      await expect(alice.page.getByText(title)).toHaveCount(0);
      await alice.page.goto(`${urls.portal}/letters/${letterId}`);
      await expect(alice.page.getByText("Letter not found")).toBeVisible();
    } finally {
      await alice.context.close();
    }
  });
});
