export type Point = { x: number; y: number };
export const pos = (x: number, y: number) => ({ x, y });
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);
export const angle = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x);
export const offset = (a: Point, r: number, t: number) =>
  pos(a.x + r * Math.cos(t), a.y + r * Math.sin(t));
export const width = 1600,
  height = 1200,
  step = 1 / 60;
export const beacon = pos(800, 540),
  spawn = pos(800, 630);
export const items = ["blade", "med", "cell", "fuse"] as const;
export type Item = (typeof items)[number];
export type Loot = Point & { kind: Item };
type Obstacle = Point & {
  w: number;
  h: number;
  kind: "tree" | "rock" | "ruin" | "tower" | "car" | "fire";
};
export const obstacles: Obstacle[] = [
  { ...beacon, w: 18, h: 14, kind: "tower" },
];
obstacles.push(
  { x: 694, y: 593, w: 39, h: 17, kind: "car" },
  { x: 729, y: 688, w: 10, h: 10, kind: "fire" },
);
for (const [x, y] of [
  [672, 525],
  [659, 692],
  [933, 541],
  [947, 578],
  [971, 708],
  [905, 755],
  [706, 762],
  [603, 633],
]) {
  obstacles.push({ x, y, w: 14, h: 12, kind: "tree" });
}
for (let y = 110; y < height; y += 200)
  for (let x = 110; x < width; x += 200) {
    const n = (x * 17 + y * 31 + (x * y) / 100) % 97;
    const p = pos(x + n - 48, y + ((n * 17) % 90) - 45);
    if (distance(p, spawn) < 205 || blocked(p, 65)) continue;
    const ruin = n % 4 === 0;
    obstacles.push({
      ...p,
      w: ruin ? 58 : 14,
      h: ruin ? 32 : 12,
      kind: ruin ? "ruin" : n % 5 ? "tree" : "rock",
    });
  }
export function blocked(p: Point, r = 10) {
  return (
    p.x < r ||
    p.y < r ||
    p.x > width - r ||
    p.y > height - r ||
    obstacles.some(
      (o) => Math.abs(o.x - p.x) < o.w + r && Math.abs(o.y - p.y) < o.h + r,
    )
  );
}
export function clear(a: Point, b: Point, r = 1) {
  const d = distance(a, b),
    t = angle(a, b);
  for (let i = 5; i < d; i += 5) if (blocked(offset(a, i, t), r)) return false;
  return true;
}
export function safe(p: Point) {
  for (let i = 0; i < 160; i += 4)
    for (let j = 0; j < 8; j++) {
      const q = offset(p, i, (j * Math.PI) / 4);
      if (!blocked(q, 21)) return q;
    }
  return { ...spawn };
}
function move(p: Point, t: number, s: number) {
  const q = offset(p, s * step, t);
  if (!blocked(pos(q.x, p.y))) p.x = q.x;
  if (!blocked(pos(p.x, q.y))) p.y = q.y;
}
export function enemy(p: Point, hunter: boolean, species = hunter ? 1 : 0) {
  return {
    ...safe(p),
    species,
    maxHp: hunter ? 86 : 60,
    phase: 0,
    hunter,
    hp: hunter ? 86 : 60,
    cd: 0,
    hit: 0,
    state: "idle",
    home: safe(p),
  };
}
export type Enemy = ReturnType<typeof enemy>;
export type Input = {
  dx: number;
  dy: number;
  aim: number;
  run: boolean;
  attack: boolean;
  guard: boolean;
};
export type Cue =
  | "hit"
  | "hurt"
  | "swing"
  | "take"
  | "power"
  | "step"
  | "die"
  | "dash"
  | "win"
  | "growl";
// Shared navigation grid. Recompute the shortest paths only when the target cell changes.
const cell = 16,
  cols = width / cell,
  rows = height / cell;
const center = (i: number) =>
  pos((i % cols) * cell + 8, Math.floor(i / cols) * cell + 8);
const index = (p: Point) =>
  Math.floor(p.y / cell) * cols + Math.floor(p.x / cell);
const passable = Array.from(
  { length: cols * rows },
  (_, i) => !blocked(center(i), 11),
);
export class Routes {
  goal = -1;
  next = new Int32Array(cols * rows);
  steer(from: Point, to: Point) {
    if (distance(from, to) < 32 && clear(from, to, 10)) return angle(from, to);
    const goal = index(to);
    if (this.goal !== goal) {
      this.goal = goal;
      this.next.fill(-1);
      this.next[goal] = goal;
      const queue = [goal];
      for (let i = 0; i < queue.length; i++) {
        const at = queue[i];
        for (const n of [at - 1, at + 1, at - cols, at + cols]) {
          if (passable[n] && this.next[n] === -1) {
            this.next[n] = at;
            queue.push(n);
          }
        }
      }
    }
    const at = index(from);
    let nearest = at;
    let best = Infinity;
    for (let y = -2; y <= 2; y++)
      for (let x = -2; x <= 2; x++) {
        const i = at + x + y * cols;
        if (!(this.next[i] >= 0)) continue;
        const d = distance(from, center(i));
        if (d < best && clear(from, center(i), 10)) {
          best = d;
          nearest = i;
        }
      }
    for (let j = 0; j < 5; j++) {
      const next = this.next[nearest];
      if (next < 0 || !clear(from, center(next), 10)) break;
      nearest = next;
    }
    return angle(from, center(nearest));
  }
}
export class World {
  private routes = new Routes();
  hero = { ...spawn };
  hp = 100;
  charge = 100;
  light = true;
  time = 0;
  facing = 0;
  walking = false;
  dash = 0;
  dodgeCooldown = 0;
  swing = 0;
  hurt = 0;
  guard = false;
  kills = 0;
  wave = false;
  won = false;
  bag = { blade: 1, med: 2, cell: 1, fuse: 0 };
  loot: Loot[] = [];
  enemies: Enemy[] = [];
  emit: (cue: Cue, p: Point) => void = () => {};
  constructor() {
    for (const [x, y] of [
      [330, 300],
      [1290, 410],
      [680, 1030],
    ]) {
      const p = safe(pos(x, y));
      this.loot.push({ ...p, kind: "fuse" });
      this.enemies.push(
        enemy(offset(p, 58, 0), true),
        enemy(offset(p, 82, 2), false),
      );
    }
    for (const [x, y] of [
      [880, 670],
      [460, 600],
      [1200, 880],
      [980, 270],
      [340, 1080],
      [1450, 110],
    ]) {
      this.loot.push({ ...safe(pos(x, y)), kind: x % 3 ? "cell" : "med" });
    }
    for (const [x, y] of [
      [1010, 610],
      [540, 720],
      [870, 340],
      [1120, 940],
      [250, 590],
      [480, 880],
    ])
      this.enemies.push(enemy(pos(x, y), false));
  }
  get radius() {
    return this.light
      ? this.charge < 20
        ? 155 + Math.sin(this.time * 34) * 24
        : 230
      : 82;
  }
  get target() {
    return this.bag.fuse === 3 || this.wave
      ? beacon
      : this.loot
          .filter((l) => l.kind === "fuse")
          .sort((a, b) => distance(a, this.hero) - distance(b, this.hero))[0];
  }
  get near() {
    return this.loot.find(
      (l) => distance(l, this.hero) < 44 && clear(this.hero, l),
    );
  }
  get ready() {
    return (
      !this.wave && this.bag.fuse === 3 && distance(beacon, this.hero) < 64
    );
  }
  interact() {
    if (this.hp <= 0 || this.won) return;
    const l = this.near;
    if (l) {
      this.bag[l.kind]++;
      this.loot.splice(this.loot.indexOf(l), 1);
      this.emit("take", l);
    } else if (this.ready) {
      this.wave = true;
      this.bag.fuse = 0;
      this.emit("power", beacon);
      this.enemies = Array.from({ length: 6 }, (_, i) =>
        enemy(offset(beacon, 185 + i * 23, i * 1.7), i % 3 === 0),
      );
    }
  }
  use(k: Item) {
    if (!this.bag[k] || this.hp <= 0 || this.won) return;
    if (k === "med" && this.hp < 100) this.hp = Math.min(100, this.hp + 45);
    else if (k === "cell" && this.charge < 100) {
      this.charge = Math.min(100, this.charge + 65);
      this.light = true;
    } else return;
    this.bag[k]--;
    this.emit("take", this.hero);
  }
  dodge() {
    if (this.dodgeCooldown <= 0 && this.hp > 0) {
      this.dash = 0.16;
      this.dodgeCooldown = 1.15;
      this.emit("dash", this.hero);
    }
  }
  respawn() {
    if (this.hp > 0) return;
    this.hero = { ...spawn };
    this.hp = 100;
    this.charge = 100;
    this.light = true;
    this.hurt = 2;
    for (const e of this.enemies)
      if (distance(e, this.hero) < 140)
        Object.assign(e, safe(offset(this.hero, 180, angle(this.hero, e))));
  }
  get power() {
    return 32;
  }
  get protection() {
    return 0;
  }
  get pace() {
    return 1;
  }
  get aggression() {
    return 1;
  }
  canMove(_point: Point) {
    return Boolean(_point);
  }
  struck(_enemy: Enemy) {
    return _enemy;
  }
  defeated(_enemy: Enemy) {
    return _enemy;
  }
  tick(input: Input, simulate = (e: Enemy) => Boolean(e)) {
    if (this.hp <= 0 || this.won) return;
    const p = this.hero;
    this.time += step;
    this.hurt -= step;
    this.swing -= step;
    this.dash -= step;
    this.dodgeCooldown -= step;
    if (this.light) {
      this.charge = Math.max(0, this.charge - step * 0.62);
      if (!this.charge) this.light = false;
    }
    this.facing = input.aim;
    this.guard = input.guard && this.swing <= 0;
    this.walking = !!(input.dx || input.dy);
    if (this.walking || this.dash > 0) {
      const old = { ...p };
      move(
        p,
        this.walking ? Math.atan2(input.dy, input.dx) : this.facing,
        this.dash > 0
          ? 450
          : this.guard
            ? 75
            : (input.run ? 184 : 119) * this.pace,
      );
      if (!this.canMove(p)) Object.assign(p, old);
      if (Math.floor(this.time * 4) !== Math.floor((this.time - step) * 4))
        this.emit("step", p);
    }
    if (input.attack && !this.guard && this.swing <= 0) {
      this.swing = 0.38;
      this.emit("swing", p);
      for (const e of this.enemies) {
        if (
          distance(e, p) > 77 ||
          Math.cos(angle(p, e) - input.aim) < 0.13 ||
          !clear(p, e)
        )
          continue;
        if (e.species === 6 && !this.light) continue;
        e.hp -= this.power;
        this.struck(e);
        e.hit = 0.16;
        this.emit("hit", e);
        if (e.hp <= 0) {
          this.kills++;
          this.defeated(e);
          if (this.kills % 3 === 0)
            this.loot.push({ ...pos(e.x, e.y), kind: "med" });
        }
      }
      this.enemies = this.enemies.filter((e) => e.hp > 0);
      if (this.wave && !this.enemies.length) {
        this.won = true;
        this.emit("win", p);
      }
    }
    for (const e of this.enemies) {
      if (!simulate(e)) continue;
      e.cd -= step;
      e.hit -= step;
      if (e.hit > 0) {
        e.state = "stunned";
        continue;
      }
      const d = distance(e, p),
        t = angle(e, p);
      const lit =
        this.light &&
        d < this.radius &&
        Math.cos(this.facing - angle(p, e)) > 0.77;
      const alert =
        this.wave ||
        e.species >= 10 ||
        d <
          (e.hunter && this.light
            ? 310
            : input.run || this.swing > 0
              ? 240
              : 175);
      if (alert && e.state === "idle") this.emit("growl", e);
      if (alert && d < 30 && clear(e, p)) {
        e.state = "attack";
        if (e.cd <= 0 && this.hurt <= 0 && this.dash <= 0) {
          e.cd = 1.1;
          this.hurt = 0.62;
          this.hp = Math.max(
            0,
            this.hp -
              Math.max(
                1,
                Math.round(
                  (this.guard ? 4 : e.species >= 10 ? 26 : e.hunter ? 22 : 15) *
                    this.aggression,
                ) - this.protection,
              ),
          );
          this.emit(this.hp ? "hurt" : "die", p);
          if (!this.hp) break;
        }
      } else if (alert) {
        const flee =
          lit && e.species === 0 && !e.hunter && !this.wave && d < 121;
        e.state = flee ? "retreat" : "chase";
        const dir = flee
          ? t + Math.PI
          : !clear(e, p, 10)
            ? this.routes.steer(e, p)
            : t;
        const speed =
          e.species === 3 ? 130 : e.phase ? 108 : e.hunter ? 90 : 65;
        const old = { ...e };
        if (flee && blocked(offset(e, 3, dir)))
          move(e, dir + Math.PI / 2, speed);
        else move(e, dir, speed);
        if (!this.canMove(e)) Object.assign(e, old);
      } else {
        e.state = "idle";
        const patrol = offset(e.home, 34, this.time * 0.6 + e.home.x);
        move(e, angle(e, patrol), 19);
      }
    }
  }
}
