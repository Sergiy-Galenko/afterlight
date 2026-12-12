import { expect, test } from "vitest";
import { Campaign, recipes, names, enemy, pos, buildings } from "./index";
const idle = { dx: 0, dy: 0, aim: 0, run: false, attack: false, guard: false };
function run(w: Campaign, seconds: number) {
  for (let i = 0; i < seconds * 60; i++) w.tick(idle);
}
test("placement rejects occupied tiles and storage persists across travel and save", () => {
  const w = new Campaign();
  w.build = 4;
  expect(w.place()).toBe(true);
  const wood = w.stock[0];
  w.build = 4;
  expect(w.place()).toBe(false);
  expect(w.stock[0]).toBe(wood);
  w.build = -1;
  w.hero.x += 20;
  w.transfer(w.current.base[0], 1, false);
  const count = w.stock[1];
  expect(w.travel(1)).toBe(true);
  expect(w.current.base).toHaveLength(0);
  const copy = Campaign.load(w.save());
  expect(copy.zone).toBe(1);
  expect(copy.travel(0)).toBe(true);
  copy.hero.x += 20;
  copy.transfer(copy.current.base[0], 1, true);
  copy.transfer(copy.current.base[0], 1, true);
  expect(copy.stock[1]).toBe(count + 1);
  expect(copy.current.base[0].stock[1]).toBe(0);
  expect(buildings.length).toBeGreaterThan(20);
});
test("resource use, stack split and no duplication with scavenger bonus", () => {
  const w = new Campaign();
  w.role = 7;
  const n = w.stock[0];
  w.drop(0, 5);
  w.interact();
  w.interact();
  expect(w.stock[0]).toBe(n);
  w.vitals.food = 10;
  w.consume(3);
  expect(w.vitals.food).toBe(30);
  w.vitals.water = 10;
  w.consume(4);
  expect(w.vitals.water).toBe(55);
});
test("equipment, crafting requirements and queue survive load", () => {
  const w = new Campaign();
  expect(names.length).toBeGreaterThan(150);
  const id = recipes.findIndex((r) => r.id === 25);
  expect(w.craft(id)).toBe(false);
  w.build = 9;
  expect(w.place()).toBe(true);
  expect(w.craft(id)).toBe(true);
  const next = Campaign.load(w.save());
  run(next, 2.2);
  expect(next.stock[25]).toBe(1);
  next.consume(25);
  expect(next.protection).toBe(1);
  expect(next.stock[25]).toBe(0);
  expect(next.craft(recipes.findIndex((r) => r.id === 150))).toBe(false);
});
test("overworld boundaries preserve district resources", () => {
  const w = new Campaign();
  w.hero = pos(1587, 630);
  w.tick({ ...idle, dx: 1 });
  expect(w.chunk).toBe(1);
  w.gain(2);
  w.current.record = true;
  const nodes = w.current.nodes;
  w.hero = pos(12, 630);
  w.tick({ ...idle, dx: -1 });
  expect(w.zone).toBe(0);
  expect(w.loot.filter((l) => l.kind === "fuse")).toHaveLength(3);
  w.hero = pos(1587, 630);
  w.tick({ ...idle, dx: 1 });
  expect(w.current.nodes).toBe(nodes);
});
test("fear, ghost replay, blackout and solar echo", () => {
  const w = new Campaign();
  w.origin = 1;
  w.enemies = [];
  w.light = false;
  run(w, 16);
  expect(w.vitals.fear).toBeGreaterThanOrEqual(15);
  w.current.restored = true;
  expect(w.powered).toBe(true);
  w.startEvent(1);
  expect(w.powered).toBe(false);
  w.startEvent(6);
  expect(w.radius).toBe(650);
  run(w, 61);
  expect(w.radius).toBeLessThan(650);
  w.current.restored = false;
  w.vitals.water = 0;
  w.hp = 1;
  run(w, 2);
  expect(w.hp).toBe(0);
  expect(w.ghost.length).toBeGreaterThan(0);
  w.respawn();
  expect(w.hp).toBe(100);
});
test("district bosses switch phase and grant unique keys", () => {
  const w = new Campaign();
  for (const z of [1, 3, 5, 7, 9]) {
    w.travel(z);
    const boss = w.enemies.find((e) => e.species >= 10)!;
    boss.hp = boss.maxHp / 2;
    w.struck(boss);
    expect(boss.phase).toBe(1);
    w.defeated(boss);
    w.defeated(boss);
  }
  expect(w.conquered).toEqual([10, 11, 12, 13, 14]);
});
test("trader checks proximity, funds and inventory", () => {
  const w = new Campaign();
  expect(w.trade(2, true)).toBe(false);
  w.hero = pos(752, 622);
  w.credits = 0;
  expect(w.trade(2, true)).toBe(false);
  expect(w.trade(2, false)).toBe(true);
  expect(w.history.length).toBe(1);
  expect(w.trade(8, false)).toBe(false);
});
test("pulse has a cooldown and affects nearby foes only", () => {
  const w = new Campaign();
  w.xp = 100;
  w.enemies = [enemy(pos(920, 620), true), enemy(pos(1450, 630), true)];
  w.cast();
  w.cast();
  expect(w.charge).toBe(85);
  expect(w.enemies[0].hit).toBeGreaterThan(0);
  expect(w.enemies[1].hit).toBe(0);
});
test("corrupted and future saves are rejected", () => {
  expect(() => Campaign.load("not-json")).toThrow();
  expect(() => Campaign.load('{"version":3}')).toThrow();
});

test("five mutually exclusive conclusions persist", () => {
  for (let i = 0; i < 5; i++) {
    const w = new Campaign();
    expect(w.finish(i)).toBe(false);
    w.travel(9);
    w.signal = true;
    w.conquered = [10, 11, 12, 13, 14];
    expect(w.finish(i)).toBe(true);
    expect(w.finish((i + 1) % 5)).toBe(false);
    const c = Campaign.load(w.save());
    expect(c.ending).toBe(i);
    if (i === 3) {
      c.respawn();
      expect(c.hp).toBe(0);
    }
  }
});
test("rescues influence faction trust and settlement", () => {
  const w = new Campaign();
  w.survivor = { ...w.hero };
  w.rescue(true);
  w.rescue(true);
  expect(w.rescued).toBe(1);
  expect(w.current.settler).toBe(0);
  expect(w.reputation[0]).toBe(3);
  expect(w.reputation[2]).toBe(-1);
});
