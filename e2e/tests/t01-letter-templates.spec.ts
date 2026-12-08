import { test, expect } from "../fixtures";
import { reset, adminLogin, urls } from "./helpers";

test.describe("Letters", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("T01 Admin saves a template and starts a letter from it after reload", async ({ page }) => {
    await adminLogin(page);
    const form = page.getByRole("form", { name: "Compose letter" });
    const template = page.getByLabel("Template");
    await expect(template.getByRole("option")).toHaveText(["Start from scratch"]);

    await form.getByLabel("Title").fill("Welcome pack");
    await form.getByLabel("Body").fill("Welcome aboard, we are glad to have you.");
    await form.getByRole("button", { name: "Save as template" }).click();
    await expect(page.getByRole("status")).toHaveText("Template saved");
    await expect(template.getByRole("option")).toHaveText(["Start from scratch", "Welcome pack"]);

    await page.reload();
    await expect(page.getByRole("heading", { name: "Letter Studio" })).toBeVisible();
    await expect(template.getByRole("option")).toHaveText(["Start from scratch", "Welcome pack"]);
    await template.selectOption({ label: "Welcome pack" });
    await expect(form.getByLabel("Title")).toHaveValue("Welcome pack");
    await expect(form.getByLabel("Body")).toHaveValue("Welcome aboard, we are glad to have you.");
    await expect(form.getByLabel("Recipient")).toHaveValue("");
  });

  test("T01 Templates API is admin only and reset clears templates", async () => {
    const login = async (email: string, password: string) =>
      ((await (await fetch(`${urls.api}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) })).json()) as { token: string }).token;
    const admin = await login("admin@example.test", "admin-pass-1");
    const alice = await login("alice@example.test", "alice-pass-1");
    const h = (t: string) => ({ Authorization: `Bearer ${t}`, "Content-Type": "application/json" });

    expect((await fetch(`${urls.api}/templates`, { headers: h(alice) })).status).toBe(403);
    const created = await fetch(`${urls.api}/templates`, { method: "POST", headers: h(admin), body: JSON.stringify({ name: "T", title: "T", body: "B" }) });
    expect(created.status).toBe(201);
    const { id } = (await created.json()) as { id: number };
    expect(((await (await fetch(`${urls.api}/templates`, { headers: h(admin) })).json()) as unknown[]).length).toBe(1);
    expect((await fetch(`${urls.api}/templates/${id}`, { method: "DELETE", headers: h(admin) })).status).toBe(200);
    await fetch(`${urls.api}/templates`, { method: "POST", headers: h(admin), body: JSON.stringify({ name: "T", title: "T", body: "B" }) });
    await reset();
    const admin2 = await login("admin@example.test", "admin-pass-1");
    expect(await (await fetch(`${urls.api}/templates`, { headers: h(admin2) })).json()).toEqual([]);
  });
});
