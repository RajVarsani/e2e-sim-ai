import { test, expect } from "../fixtures";
import { reset, urls, signIn } from "./helpers";

const LOCKED = "Too many attempts. Try again in 10 minutes.";

const login = (email: string, password: string) =>
  fetch(`${urls.api}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

test.describe("Login lockout", () => {
  test.use({ expectedErrors: ["Invalid email or password", LOCKED] });
  test.beforeEach(async () => {
    await reset();
  });

  test("T20 API locks out after 5 failures, even with the right password; reset clears it", async () => {
    for (let i = 0; i < 4; i++) expect((await login("alice@example.test", "nope")).status).toBe(401);
    const fifth = await login("alice@example.test", "nope");
    expect(fifth.status).toBe(401);

    const locked = await login("alice@example.test", "alice-pass-1");
    expect(locked.status).toBe(429);
    expect(await locked.json()).toEqual({ error: LOCKED });

    // other emails are unaffected
    expect((await login("bob@example.test", "bob-pass-1")).status).toBe(200);

    await reset();
    expect((await login("alice@example.test", "alice-pass-1")).status).toBe(200);
  });

  test("T20 A successful login before the limit resets the counter", async () => {
    for (let i = 0; i < 4; i++) await login("bob@example.test", "nope");
    expect((await login("bob@example.test", "bob-pass-1")).status).toBe(200);
    for (let i = 0; i < 4; i++) expect((await login("bob@example.test", "nope")).status).toBe(401);
    expect((await login("bob@example.test", "bob-pass-1")).status).toBe(200);
  });

  for (const app of ["admin", "portal"] as const) {
    test(`T20 ${app} shows the lockout message; one wrong password shows the normal error`, async ({ page }) => {
      const email = app === "admin" ? "admin@example.test" : "alice@example.test";
      const pass = app === "admin" ? "admin-pass-1" : "alice-pass-1";
      await page.goto(urls[app]);
      await signIn(page, email, "wrong");
      await expect(page.getByRole("alert")).toHaveText("Invalid email or password");

      for (let i = 0; i < 4; i++) await login(email, "wrong");
      await page.getByLabel("Password").fill(pass);
      await page.getByRole("button", { name: "Sign in" }).click();
      await expect(page.getByRole("alert")).toHaveText(LOCKED);
      await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    });
  }
});
