import { test, expect } from "@playwright/test";

test("home page shows BCI Rule 36 disclaimer and factual copy", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "I agree and proceed" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Civil litigation");
});

test("unauthenticated access to /admin redirects to /admin/login", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("health endpoint returns ok JSON", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.ok()).toBe(true);
  const body = await res.json();
  expect(body.status).toBe("ok");
});
