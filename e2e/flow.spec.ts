import { Motion } from "../apps/web/src/motion";
import {
  Campaign,
  buildings,
  enemy,
  creatures,
  obstacles,
  pos,
} from "../packages/core/index";
import { test, expect } from "@playwright/test";
test("menu, supplies, pause and second session", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await expect(page.locator("nav button")).toHaveCount(3);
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

test("animated objects advance only while the campaign is running", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const world = new Campaign();
  world.current.nodes = [];
  world.current.restored = true;
  world.current.powerUntil = 40;
  world.pet = 4;
  world.vehicle = 1;
  world.riding = true;
  world.current.base = buildings.map((_, i) => ({
    x: 594 + (i % 9) * 49,
    y: 520 + Math.floor(i / 9) * 94,
    id: i,
    hp: 100,
    level: 1,
    open: false,
    stock: {},
    due: 30,
  }));
  world.enemies = creatures.map((_, i) =>
    enemy(pos(600 + (i % 8) * 60, 735 + Math.floor(i / 8) * 42), false, i),
  );
  await page.goto("/");
  await page.evaluate(
    (raw) => localStorage.setItem("al.run.2", raw),
    world.save(),
  );
  await page.reload();
  await page.getByText("Продовжити").click();
  const canvas = page.locator("canvas");
  await expect(canvas).toBeVisible();
  expect(
    await canvas.evaluate((el: HTMLCanvasElement) => !!el.getContext("webgl2")),
  ).toBe(true);
  const sample = async () => {
    const { width, height } = page.viewportSize()!;
    const pixels = await page.screenshot({
      clip: {
        x: width / 2 - 130,
        y: height / 2 - 100,
        width: 260,
        height: 200,
      },
    });
    return pixels.toString("base64");
  };
  const first = await sample();
  await expect.poll(sample).not.toBe(first);
  await page.keyboard.press("Escape");
  await expect(page.locator(".panel")).toBeVisible();
  await page.waitForTimeout(650);
  const paused = await sample();
  await page.waitForTimeout(260);
  expect(await sample()).toBe(paused);
  await page.keyboard.press("Escape");
  await expect.poll(sample).not.toBe(paused);
  expect(errors).toEqual([]);
});

test("rotating the camera keeps movement and cursor aim relative to the screen", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("nav button").first().click();
  await expect(page.locator(".waypoint")).toBeVisible();
  const data = () =>
    page.evaluate(() => {
      window.dispatchEvent(new Event("pagehide"));
      return JSON.parse(localStorage["al.run.2"]).data as {
        hero: { x: number; y: number };
        facing: number;
      };
    });
  const { width, height } = page.viewportSize()!;
  await page.mouse.move(width / 2, height / 2);
  await page.mouse.down({ button: "middle" });
  await page.mouse.move(width / 2 + 224, height / 2, { steps: 4 });
  await page.mouse.up({ button: "middle" });
  await page.mouse.move(width / 2 + 150, height / 2);
  await expect
    .poll(async () => (await data()).facing)
    .toBeCloseTo(Math.PI / 2, 0);
  await page.keyboard.down("d");
  await expect.poll(async () => (await data()).hero.y).toBeGreaterThan(646);
  await page.keyboard.up("d");
  expect((await data()).hero.x).toBeCloseTo(800, 0);
  await page.mouse.wheel(0, -120);
  await expect
    .poll(() => page.evaluate(() => Number(localStorage.zoom)))
    .toBeGreaterThan(1);
  await page.keyboard.press("v");
  await expect
    .poll(() => page.evaluate(() => Number(localStorage.zoom)))
    .toBe(1);
  await expect
    .poll(async () => Math.abs((await data()).facing))
    .toBeLessThan(0.3);
});

test("underground 3D scene supports finding a key and saving a rescue", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const w = new Campaign();
  const ruin = obstacles.find((o) => o.kind === "ruin")!;
  w.hero = pos(ruin.x, ruin.y + 58);
  w.current.nodes = [];
  w.enemies = [];
  w.loot = [];
  await page.goto("/");
  await page.evaluate((raw) => localStorage.setItem("al.run.2", raw), w.save());
  await page.reload();
  await page.getByText("Продовжити").click();
  await expect(page.locator(".mission")).toBeVisible();
  await page.keyboard.press("j");
  await page.getByText(/Підвал •/).click();
  const maze = page.locator("canvas.maze");
  await expect(maze).toBeVisible();
  expect(
    await maze.evaluate((el: HTMLCanvasElement) => !!el.getContext("webgl2")),
  ).toBe(true);
  for (const k of "ddssaassddddddwwaawwdddd") await page.keyboard.press(k);
  await expect(page.locator(".cellar p")).toContainText("Знайди вцілілого");
  for (const k of "aaaassddddssss") await page.keyboard.press(k);
  await expect(maze).toHaveCount(0);
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage["al.run.2"]).data.survivor,
    ),
  ).toBeTruthy();
  expect(errors).toEqual([]);
});

test("motion tracks distance, reversible doors and build progress without changing saves", () => {
  const w = new Campaign(),
    m = new Motion();
  m.begin(w, 0);
  const point = { x: 100, y: 100 };
  m.pose(point, 0);
  point.x += 5;
  const stride = m.pose(point, 0.05).stride;
  expect(stride).toBeGreaterThan(0);
  expect(m.pose(point, 0.1).stride).toBe(stride);
  expect(m.pose(point, 0.1).speed).toBe(0);
  expect(m.opening(point, false, 0)).toBe(0);
  const half = m.opening(point, true, 0.1);
  expect(half).toBeGreaterThan(0);
  expect(half).toBeLessThan(1);
  expect(m.opening(point, false, 0.2)).toBeCloseTo(0);
  expect(m.opening(point, true, 0.5)).toBe(1);
  w.emit = (cue, p) => m.cue(cue, p, w);
  w.build = 4;
  expect(w.place()).toBe(true);
  const chest = w.current.base[0],
    snapshot = w.save();
  expect(m.construction(chest, w.time)).toBe(0);
  expect(m.construction(chest, w.time + 0.5)).toBe(1);
  expect(w.save()).toEqual(snapshot);
});
