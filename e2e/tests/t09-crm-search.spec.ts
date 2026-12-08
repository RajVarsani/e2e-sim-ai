import { test, expect } from "../fixtures";
import { reset, urls, portalLogin, signIn } from "./helpers";

test.describe("Letters", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("T09 Portal CRM client search", async ({ page }) => {
    await portalLogin(page, "alice");
    await page.getByRole("button", { name: "Connect your CRM" }).click();
    await signIn(page, "crm.user@example.test", "crm-pass-1");
    await page.getByRole("button", { name: "Allow" }).click();
    await expect(page).toHaveURL(new RegExp(`^${urls.portal}/`));

    const clients = page.getByRole("list", { name: "CRM clients" });
    await expect(clients.getByRole("listitem")).toHaveCount(4);

    const search = page.getByLabel("Search clients");
    await search.fill("JORDAN");
    await expect(clients.getByRole("listitem")).toHaveCount(1);
    await expect(clients).toContainText("Jordan Lee");
    await expect(page.getByRole("heading", { name: "Clients (4)" })).toBeVisible();

    await search.fill("example");
    await expect(clients.getByRole("listitem").first()).toBeVisible();

    await search.fill("zzz-nobody");
    await expect(page.getByText("No clients found.")).toBeVisible();
    await expect(clients.getByRole("listitem")).toHaveCount(0);

    await search.fill("");
    await expect(clients.getByRole("listitem")).toHaveCount(4);
    await expect(page.getByText("No clients found.")).toHaveCount(0);
  });

  test("T09 GET /crm/clients filters by name or email, case-insensitive", async ({ page }) => {
    await portalLogin(page, "alice");
    await page.getByRole("button", { name: "Connect your CRM" }).click();
    await signIn(page, "crm.user@example.test", "crm-pass-1");
    await page.getByRole("button", { name: "Allow" }).click();
    await expect(page.getByRole("list", { name: "CRM clients" }).getByRole("listitem")).toHaveCount(4);

    const token = await page.evaluate(() => localStorage.getItem("token"));
    const get = async (q?: string) => {
      const r = await fetch(`${urls.api}/crm/clients${q === undefined ? "" : `?q=${encodeURIComponent(q)}`}`, { headers: { Authorization: `Bearer ${token}` } });
      expect(r.status).toBe(200);
      return (await r.json()) as { name: string; email: string }[];
    };
    expect(await get()).toHaveLength(4);
    expect((await get("sam")).map((c) => c.name)).toEqual(["Sam Patel"]);
    expect(await get("nomatch")).toEqual([]);
    const email = (await get()).find((c) => c.name === "Riley Chen")!.email;
    expect((await get(email.toUpperCase())).map((c) => c.name)).toEqual(["Riley Chen"]);
  });
});
