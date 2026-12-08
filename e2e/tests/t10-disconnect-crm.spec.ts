import { test, expect } from "../fixtures";
import { reset, urls, portalLogin, signIn } from "./helpers";

async function connect(page: import("@playwright/test").Page) {
  await page.getByRole("button", { name: "Connect your CRM" }).click();
  // the CRM keeps its own session, so the sign-in form only shows on the first connect
  await expect(page.getByRole("heading", { name: "CRM sign in" }).or(page.getByRole("heading", { name: "Authorize access" }))).toBeVisible();
  if (await page.getByRole("heading", { name: "CRM sign in" }).isVisible()) await signIn(page, "crm.user@example.test", "crm-pass-1");
  await page.getByRole("button", { name: "Allow" }).click();
  await expect(page).toHaveURL(new RegExp(`^${urls.portal}/`));
  await expect(page.getByRole("status").filter({ hasText: "Your CRM is connected" })).toBeVisible();
}

test.describe("CRM disconnect", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("T10 Disconnect CRM hides clients, shows Connect CRM, and reconnecting works", async ({ page }) => {
    await portalLogin(page, "alice");
    await connect(page);
    await expect(page.getByRole("list", { name: "CRM clients" }).getByRole("listitem")).toHaveCount(4);

    await page.getByRole("button", { name: "Disconnect CRM" }).click();
    await expect(page.getByRole("button", { name: "Connect your CRM" })).toBeVisible();
    await expect(page.getByRole("list", { name: "CRM clients" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Disconnect CRM" })).toHaveCount(0);

    // stays disconnected after reload
    await page.reload();
    await expect(page.getByRole("button", { name: "Connect your CRM" })).toBeVisible();

    await connect(page);
    await expect(page.getByRole("heading", { name: "Clients (4)" })).toBeVisible();
  });
});
