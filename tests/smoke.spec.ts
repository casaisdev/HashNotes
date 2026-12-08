import { test, expect } from "@playwright/test";

test("home page loads with strict CSP and no console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", (err) => errors.push(err.message));

  // The notes list comes from Pinata; stub it so the smoke test does not depend on external services.
  await page.route("**/api/notes?**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ items: [] }) })
  );

  const response = await page.goto("/");
  expect(response?.status()).toBe(200);

  const csp = response?.headers()["content-security-policy"] ?? "";
  expect(csp).toContain("script-src 'self' 'nonce-");

  await expect(page).toHaveTitle(/HashNotes/);
  await expect(page.getByRole("link", { name: "Go to home" })).toBeVisible();
  await expect(page.getByPlaceholder("Type your note…")).toBeVisible();

  // Wait for hydration and the client-side notes request.
  await page.waitForLoadState("networkidle");

  expect(errors, errors.join("\n")).toEqual([]);
});
