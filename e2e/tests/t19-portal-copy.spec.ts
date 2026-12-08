import { test, expect } from "../fixtures";
import { reset, urls, portalLogin, signIn } from "./helpers";

test.describe("Portal copy", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("T19 Portal uses the friendlier copy", async ({ page }) => {
    await portalLogin(page, "alice");
    await expect(page).toHaveTitle("My letters");
    await expect(page.getByRole("heading", { name: "My letters" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Inbox" })).toHaveCount(0);
    await expect(page.getByText("You have no letters yet.")).toBeVisible();
    await expect(page.getByText("No letters yet.", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Connect CRM", exact: true })).toHaveCount(0);

    await page.getByRole("button", { name: "Connect your CRM" }).click();
    await signIn(page, "crm.user@example.test", "crm-pass-1");
    await page.getByRole("button", { name: "Allow" }).click();
    await expect(page).toHaveURL(new RegExp(`^${urls.portal}/`));
    await expect(page.getByRole("status")).toHaveText("Your CRM is connected");
  });
});
