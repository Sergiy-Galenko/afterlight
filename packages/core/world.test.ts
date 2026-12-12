import { expect, test } from "vitest";
import {
  Routes,
  World,
  angle,
  beacon,
  blocked,
  distance,
  pos,
  spawn,
} from "./index";
const idle = { dx: 0, dy: 0, aim: 0, run: false, attack: false, guard: false };
test("solid tower and world edges stop running and dodges", () => {
  const w = new World();
  w.enemies = [];
  for (let i = 0; i < 90; i++) w.tick({ ...idle, dy: -1, run: true });
  w.dodge();
  for (let i = 0; i < 20; i++) w.tick({ ...idle, dy: -1 });
  expect(w.hero.y).toBeGreaterThanOrEqual(beacon.y + 24);
  expect(w.hero.y).toBeLessThan(568);
  expect(blocked(pos(-1, 30))).toBe(true);
});
test("supplies are acquired once, and cannot be spent at full health", () => {
  const w = new World();
  w.interact();
  expect(w.bag.fuse).toBe(0);
  const med = w.loot.find((l) => l.kind === "med")!;
  w.hero = pos(med.x, med.y);
  w.interact();
  w.interact();
  expect(w.bag.med).toBe(3);
  w.use("med");
  expect(w.bag.med).toBe(3);
  w.hp = 50;
  w.use("med");
  expect(w.hp).toBe(95);
  expect(w.bag.med).toBe(2);
});
test("battery depletion reduces sight and replacement restores it", () => {
  const w = new World();
  w.charge = 0.001;
  w.tick(idle);
  expect(w.light).toBe(false);
  expect(w.radius).toBe(82);
  w.use("cell");
  expect(w.radius).toBe(230);
  expect(w.bag.cell).toBe(0);
});
test("light separates retreating shadows from hunters", () => {
  const w = new World();
  for (const e of w.enemies.slice(0, 2)) Object.assign(e, pos(880, 630));
  w.tick(idle);
  expect(w.enemies.slice(0, 2).map((e) => e.state)).toEqual([
    "chase",
    "retreat",
  ]);
});
test("directional strike, cooldown and enemy death", () => {
  const w = new World();
  w.light = false;
  w.enemies = [w.enemies[1]];
  Object.assign(w.enemies[0], pos(841, 630));
  w.tick({ ...idle, attack: true, aim: Math.PI });
  expect(w.enemies[0].hp).toBe(60);
  for (let i = 0; i < 80; i++) w.tick({ ...idle, attack: true });
  expect(w.kills).toBe(1);
});
test("block, death, frozen simulation, respawn with inventory", () => {
  const w = new World();
  Object.assign(w.enemies[0], pos(810, 630));
  w.tick({ ...idle, guard: true });
  expect(w.hp).toBe(96);
  for (let i = 0; i < 600; i++) w.tick(idle);
  expect(w.hp).toBe(0);
  const t = w.time;
  w.tick(idle);
  expect(w.time).toBe(t);
  w.respawn();
  expect(w.hero).toEqual(spawn);
  expect(w.hp).toBe(100);
  expect(w.bag.med).toBe(2);
});
test("all fuses accessible, wave converges, player can finish", () => {
  const w = new World();
  const routes = new Routes();
  function walkTo(target: { x: number; y: number }, radius: number) {
    for (let i = 0; i < 1500 && distance(w.hero, target) > radius; i++) {
      const t = routes.steer(w.hero, target);
      const foe = w.enemies
        .slice()
        .sort((a, b) => distance(a, w.hero) - distance(b, w.hero))[0];
      const attack = !!foe && distance(foe, w.hero) < 70;
      if (w.hp < 50) w.use("med");
      if (!w.hp) w.respawn();
      w.tick({
        ...idle,
        dx: Math.cos(t),
        dy: Math.sin(t),
        run: true,
        aim: attack ? angle(w.hero, foe) : t,
        attack,
      });
    }
    expect(distance(w.hero, target)).toBeLessThanOrEqual(radius);
  }
  for (const item of w.loot.filter((l) => l.kind === "fuse")) {
    expect(blocked(item)).toBe(false);
    walkTo(item, 32);
    w.interact();
  }
  expect(w.bag.fuse).toBe(3);
  walkTo(pos(800, 590), 5);
  w.interact();
  expect(w.wave).toBe(true);
  for (let i = 0; i < 1200 && !w.won; i++) {
    const target = w.enemies.sort(
      (a, b) => distance(a, w.hero) - distance(b, w.hero),
    )[0];
    if (w.hp < 50) w.use("med");
    w.tick({
      ...idle,
      aim: angle(w.hero, target),
      attack: distance(w.hero, target) < 74,
    });
  }
  expect(w.enemies).toEqual([]);
  expect(w.won).toBe(true);
});
