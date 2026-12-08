import { test, expect } from "../fixtures";
import { reset, urls, signIn, adminLogin, createLetter } from "./helpers";

async function login(email: string, password: string) {
  const r = await fetch(`${urls.api}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
  const { token } = (await r.json()) as { token: string };
  return { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
}

test.describe("Editor role", () => {
  test.use({ expectedErrors: ["This account cannot sign in here"] });
  test.beforeEach(async () => {
    await reset();
  });

  test("T13 Editor drafts and edits letters but cannot send; role shown in header", async ({ page }) => {
    await page.goto(urls.admin);
    await signIn(page, "editor@example.test", "editor-pass-1");
    await expect(page.getByRole("heading", { name: "Letter Studio" })).toBeVisible();
    await expect(page.getByText("Eddie Editor (editor)")).toBeVisible();

    await createLetter(page, "Editor draft", "Draft body", "Alice");
    const row = page.getByRole("row").filter({ hasText: "Editor draft" });
    await expect(row.getByRole("cell", { name: "draft", exact: true })).toBeVisible();
    await expect(row.getByRole("button", { name: "Send" })).toHaveCount(0);
    await expect(row.getByRole("button", { name: "Resend" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Publish selected" })).toHaveCount(0);

    await row.getByRole("button", { name: "Edit" }).click();
    await page.getByRole("form", { name: "Edit letter" }).getByLabel("Title").fill("Editor draft v2");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("row").filter({ hasText: "Editor draft v2" })).toBeVisible();
  });

  test("T13 Admin header shows role and keeps Send", async ({ page }) => {
    await adminLogin(page);
    await expect(page.getByText("Admin User (admin)")).toBeVisible();
    await createLetter(page, "Admin draft", "Body", "Alice");
    await expect(page.getByRole("row").filter({ hasText: "Admin draft" }).getByRole("button", { name: "Send" })).toBeVisible();
  });

  test("T13 API: editor publish is 403, admin publish works, portal cannot use admin routes", async () => {
    const editor = await login("editor@example.test", "editor-pass-1");
    const admin = await login("admin@example.test", "admin-pass-1");
    const users = (await (await fetch(`${urls.api}/users`, { headers: editor })).json()) as { id: number }[];
    const created = await fetch(`${urls.api}/letters`, { method: "POST", headers: editor, body: JSON.stringify({ title: "E", body: "B", recipientId: users[0].id }) });
    expect(created.status).toBe(201);
    const { id } = (await created.json()) as { id: number };
    expect((await fetch(`${urls.api}/letters`, { headers: editor })).status).toBe(200);
    expect((await fetch(`${urls.api}/letters/${id}`, { method: "PUT", headers: editor, body: JSON.stringify({ title: "E2" }) })).status).toBe(200);

    const denied = await fetch(`${urls.api}/letters/${id}/publish`, { method: "POST", headers: editor });
    expect(denied.status).toBe(403);
    expect(await denied.json()).toEqual({ error: "Only admins can publish" });
    expect((await fetch(`${urls.api}/letters/${id}/publish`, { method: "POST", headers: admin })).status).toBe(200);

    const alice = await login("alice@example.test", "alice-pass-1");
    expect((await fetch(`${urls.api}/letters`, { headers: alice })).status).toBe(403);
  });

  test("T13 Portal users still cannot sign in to admin", async ({ page }) => {
    await page.goto(urls.admin);
    await signIn(page, "alice@example.test", "alice-pass-1");
    await expect(page.getByRole("alert")).toHaveText("This account cannot sign in here");
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  });
});
