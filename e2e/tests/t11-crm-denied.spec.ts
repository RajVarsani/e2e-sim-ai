import { test, expect } from "../fixtures";
import { reset, urls, portalLogin, signIn } from "./helpers";

test.describe("CRM connect failures", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("T11 Denying CRM access shows a cancelled message with a way back", async ({ page }) => {
    await portalLogin(page, "alice");
    await page.getByRole("button", { name: "Connect your CRM" }).click();
    await signIn(page, "crm.user@example.test", "crm-pass-1");
    await page.getByRole("button", { name: "Deny" }).click();
    await expect(page).toHaveURL(new RegExp(`^${urls.portal}/crm/callback`));
    await expect(page.getByRole("status")).toHaveText("CRM connection was cancelled.");
    await page.getByRole("link", { name: "Back to inbox" }).click();
    await expect(page.getByRole("heading", { name: "My letters" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Connect your CRM" })).toBeVisible();
  });

  test("T11 Other CRM failures keep the failed message and offer a way back", async ({ page }) => {
    await portalLogin(page, "alice");
    await page.goto(`${urls.portal}/crm/callback?error=server_error`);
    await expect(page.getByRole("status")).toHaveText("CRM connection failed");
    await page.getByRole("link", { name: "Back to inbox" }).click();
    await expect(page.getByRole("heading", { name: "My letters" })).toBeVisible();
  });
});
