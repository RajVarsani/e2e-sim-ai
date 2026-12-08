// spec: specs/letters.plan.md
// seed: seed.spec.ts

import { test, expect } from "../fixtures";
import { reset, adminLogin, createLetter, urls } from "./helpers";

test.describe("Letters", () => {
  test.beforeEach(async () => {
    await reset();
  });

  test("S4 Published letters are read-only; Duplicate creates an editable draft", async ({ page }) => {
    const title = "Welcome for Alice";
    const body = "Hello Alice, welcome aboard.";

    await adminLogin(page);
    await createLetter(page, title, body, "Alice");
    const row = page.getByRole("row").filter({ hasText: title });
    await expect(row.getByRole("button", { name: "Edit" })).toBeVisible();
    await expect(row.getByRole("button", { name: "Duplicate" })).toHaveCount(0);

    await row.getByRole("button", { name: "Send" }).click();
    await expect(row.getByRole("cell", { name: "delivered" })).toBeVisible({ timeout: 15_000 });
    await expect(row.getByRole("button", { name: "Edit" })).toHaveCount(0);

    // API refuses edits of published letters
    const token = await page.evaluate(() => Object.values(localStorage)[0] as string);
    const letters = await (await fetch(`${urls.api}/letters`, { headers: { Authorization: `Bearer ${token}` } })).json() as { id: number; title: string }[];
    const id = letters.find((l) => l.title === title)!.id;
    const put = await fetch(`${urls.api}/letters/${id}`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ body: "changed" }),
    });
    expect(put.status).toBe(409);
    expect(await put.json()).toEqual({ error: "Published letters cannot be edited" });

    // Duplicate creates a draft copy that can be edited and sent
    await row.getByRole("button", { name: "Duplicate" }).click();
    const copy = page.getByRole("row").filter({ hasText: `Copy of ${title}` });
    await expect(copy).toBeVisible();
    await expect(copy.getByRole("cell", { name: "draft" })).toBeVisible();
    await expect(copy).toContainText("Alice Portal");
    await copy.getByRole("button", { name: "Edit" }).click();
    const editForm = page.getByRole("form", { name: "Edit letter" });
    await expect(editForm.getByLabel("Body")).toHaveValue(body);
    await editForm.getByLabel("Body").fill("Edited copy");
    await editForm.getByRole("button", { name: "Save changes" }).click();
    await copy.getByRole("button", { name: "Send" }).click();
    await expect(copy.getByRole("cell", { name: "delivered" })).toBeVisible({ timeout: 15_000 });
  });
});
