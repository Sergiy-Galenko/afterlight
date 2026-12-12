import { test, expect } from "@playwright/test";
test("two clients share a server, local chat and an atomic sale", async ({
  browser,
  baseURL,
}) => {
  const pages = await Promise.all([
    browser.newPage({ baseURL }),
    browser.newPage({ baseURL }),
  ]);
  for (const [i, page] of pages.entries()) {
    await page.goto("/");
    await page.getByText("Мережева гра").click();
    await page.locator("[name=name]").fill("Echo" + i);
    await page.locator("[name=password]").fill("temporary-testing");
    if (i) await page.getByText("Створити кімнату").click();
    await page.getByText("Увійти").click();
    await expect(page.locator(".session")).toBeVisible();
    await expect(page.locator(".session")).toContainText("Echo" + i);
  }
  const [a, b] = pages;
  await expect(a.locator("aside")).toContainText("2/8");
  await a.locator("#chat").fill("Сигнал отримано");
  await a.locator("#chat").press("Enter");
  await expect(b.locator(".messages")).toContainText("Сигнал отримано");
  await a.getByText("Продати аптечку").click();
  await b.getByText("Купити · Echo0").click();
  await expect(a.locator(".session")).toContainText("14 CR");
  await expect(b.locator(".session")).toContainText("6 CR");
  await expect(b.locator(".session")).toContainText("H × 3");
  await a.keyboard.press("b");
  await expect(b.locator(".session")).toContainText("Вогнище (3 CR) × 1");
  await a.getByText("Аукціон • аптечка").click();
  await b.getByText(/Ставка · Echo0/).click();
  await expect(b.locator(".session")).toContainText("2 CR");
  await a.close();
  await expect(b.locator(".session")).toContainText("6 CR");
  await b.reload();
  await b.getByText("Мережева гра").click();
  await b.getByText("Новий локальний акаунт").click();
  await b.locator("[name=name]").fill("Echo1");
  await b.locator("[name=password]").fill("wrong-secret");
  await b.getByText("Увійти").click();
  await expect(b.locator("strong")).toContainText("Невірні");
  await b.locator("[name=password]").fill("temporary-testing");
  await b.getByText("Увійти").click();
  await expect(b.locator(".session")).toBeVisible();
  await b.close();
});
test("build, craft and continue the same district after reload", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Нова гра").click();
  await expect(page.locator("canvas")).toBeVisible();
  await page.keyboard.press("b");
  await page.locator(".tiles button").first().click();
  await page.keyboard.press("e");
  await page.keyboard.press("c");
  await page.locator(".atlas article button:enabled").first().click();
  await expect(page.locator(".atlas")).toContainText("1/5");
  await page.keyboard.press("Escape");
  await page.keyboard.press("m");
  await page.getByText(/Мертвий ліс/).click();
  await expect(page.locator(".field")).toContainText("Мертвий ліс");
  await page.reload();
  await page.getByText("Продовжити").click();
  await expect(page.locator(".field")).toContainText("Мертвий ліс");
});

test("private rooms require their key and stay off the public list", async ({
  browser,
  baseURL,
}) => {
  const host = await browser.newPage({ baseURL });
  const guest = await browser.newPage({ baseURL });
  await host.goto("/");
  await host.getByText("Мережева гра").click();
  await host.locator("[name=name]").fill("Host01");
  await host.locator("[name=password]").fill("local-only-pass");
  await host.locator("[name=key]").fill("private123");
  await host.getByPlaceholder("Код кімнати").fill("Vault01");
  await host.getByText("Увійти").click();
  await expect(host.locator(".session")).toBeVisible();
  await guest.goto("/?room=Vault01");
  await expect(guest.locator(".net button.row")).toHaveCount(0);
  await guest.locator("[name=name]").fill("Guest01");
  await guest.locator("[name=password]").fill("local-only-pass");
  await guest.getByText("Увійти").click();
  await expect(guest.locator(".net strong")).toBeVisible();
  await guest.locator("[name=key]").fill("private123");
  await guest.getByText("Увійти").click();
  await expect(host.locator("aside")).toContainText("Guest01");
  await guest.close();
  await host.close();
});
