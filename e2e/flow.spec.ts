import { test, expect } from "@playwright/test";
test("menu, supplies, pause and second session", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Нова гра").click();
  await expect(page.locator("canvas")).toBeVisible();
  await page.keyboard.down("d");
  await page.keyboard.down("s");
  await expect(page.locator(".prompt")).toBeVisible({ timeout: 3500 });
  await page.keyboard.up("d");
  await page.keyboard.up("s");
  await page.keyboard.press("e");
  await page.keyboard.press("i");
  await expect(page.getByText(/Батарея.*× 2/)).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await button("Головне меню").click();
  await button("Вийти").click();
  await button("Мова").click();
  page.once("dialog", (dialog) => dialog.accept());
  await button("New game").click();
  await expect(page.locator("canvas")).toHaveCount(1);
  await expect(page.locator(".mission")).toContainText("Find fuses");
  expect(errors).toEqual([]);
});
test("touch HUD, pause and resume", async ({ browser }) => {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  await page.goto("/");
  await page.locator("nav button").first().tap();
  await expect(page.locator(".stick")).toBeVisible();
  await page.locator(".attack").tap();
  await page.getByLabel("Пауза").tap();
  await page.getByText("Продовжити").tap();
  await expect(page.locator(".mission")).toBeVisible();
});
