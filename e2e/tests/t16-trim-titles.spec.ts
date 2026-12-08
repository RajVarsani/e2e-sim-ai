import { test, expect } from "../fixtures";
import { reset, urls, adminLogin, createLetter } from "./helpers";

test.describe("Letter validation", () => {
  test.use({ expectedErrors: ["Title is required"] });
  test.beforeEach(async () => {
    await reset();
  });

  test("T16 Whitespace-only title is rejected in admin, keeps the form and clears on next save", async ({ page }) => {
    await adminLogin(page);
    const form = page.getByRole("form", { name: "Compose letter" });
    await createLetter(page, "   ", "Some body", "Alice");
    await expect(page.getByRole("alert")).toHaveText("Title is required");
    await expect(form.getByLabel("Body")).toHaveValue("Some body");
    await expect(form.getByLabel("Title")).toHaveValue("   ");
    await expect(page.getByText("Nothing here yet. Compose your first letter above.")).toBeVisible();

    await form.getByLabel("Title").fill("  Padded title  ");
    await form.getByRole("button", { name: "Save draft" }).click();
    await expect(page.getByRole("alert")).toHaveCount(0);
    await expect(page.getByRole("cell", { name: "Padded title", exact: true })).toBeVisible();
  });

  test("T16 API trims title and body and rejects blanks on create and update", async () => {
    const login = await fetch(`${urls.api}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "admin@example.test", password: "admin-pass-1" }) });
    const { token } = (await login.json()) as { token: string };
    const h = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
    const users = (await (await fetch(`${urls.api}/users`, { headers: h })).json()) as { id: number }[];
    const post = (b: object) => fetch(`${urls.api}/letters`, { method: "POST", headers: h, body: JSON.stringify({ recipientId: users[0].id, ...b }) });

    const blankTitle = await post({ title: "   ", body: "B" });
    expect(blankTitle.status).toBe(400);
    expect(await blankTitle.json()).toEqual({ error: "Title is required" });
    const blankBody = await post({ title: "T", body: " \n " });
    expect(blankBody.status).toBe(400);
    expect(await blankBody.json()).toEqual({ error: "Body is required" });

    const ok = await post({ title: "  T  ", body: "  B  " });
    expect(ok.status).toBe(201);
    const letter = (await ok.json()) as { id: number; title: string; body: string };
    expect([letter.title, letter.body]).toEqual(["T", "B"]);

    const put = (b: object) => fetch(`${urls.api}/letters/${letter.id}`, { method: "PUT", headers: h, body: JSON.stringify(b) });
    const badPut = await put({ title: "  " });
    expect(badPut.status).toBe(400);
    expect(await badPut.json()).toEqual({ error: "Title is required" });
    const badBody = await put({ body: "  " });
    expect(await badBody.json()).toEqual({ error: "Body is required" });
    const goodPut = await put({ title: " New ", body: " Body2 " });
    expect(goodPut.status).toBe(200);
    expect(await goodPut.json()).toMatchObject({ title: "New", body: "Body2" });
  });
});
