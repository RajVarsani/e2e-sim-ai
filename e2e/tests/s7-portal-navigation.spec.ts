import { test, expect } from "../fixtures";
import { reset, adminLogin, portalLogin, createLetter, newSession, urls } from "./helpers";

test.describe("Portal navigation", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("S7 Letter and back links navigate without a page reload, deep links still work", async ({ page, browser }) => {
    const title = "Navigation letter";
    await adminLogin(page);
    await createLetter(page, title, "Nav body", "Alice");
    const row = page.getByRole("row").filter({ hasText: title });
    await row.getByRole("button", { name: "Send" }).click();
    await expect(row.getByRole("cell", { name: "delivered" })).toBeVisible({ timeout: 15_000 });

    const alice = await newSession(browser);
    try {
      const p = alice.page;
      await portalLogin(p, "alice");
      await p.evaluate(() => { (window as unknown as { __noReload: boolean }).__noReload = true; });
      const stillLoaded = () => p.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload === true);

      await p.getByRole("link", { name: title }).click();
      await expect(p).toHaveURL(/\/letters\/\d+$/);
      await expect(p.getByRole("article", { name: "Letter content" })).toHaveText("Nav body");
      expect(await stillLoaded()).toBe(true);

      await p.getByRole("link", { name: "Back to inbox" }).click();
      await expect(p).toHaveURL(urls.portal + "/");
      await expect(p.getByRole("heading", { name: "My letters" })).toBeVisible();
      expect(await stillLoaded()).toBe(true);

      await p.goBack();
      await expect(p.getByRole("article", { name: "Letter content" })).toBeVisible();
      expect(await stillLoaded()).toBe(true);

      await p.reload();
      await expect(p.getByRole("article", { name: "Letter content" })).toHaveText("Nav body");
    } finally {
      await alice.context.close();
    }
  });
});
