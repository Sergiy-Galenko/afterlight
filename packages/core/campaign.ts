import {
  World,
  offset,
  distance,
  safe,
  enemy,
  blocked,
  pos,
  step,
  beacon,
  obstacles,
  type Point,
  type Enemy,
  type Input,
  type Loot,
} from "./world";
import {
  bonus,
  slot,
  recipes,
  tier,
  names,
  zones,
  events,
  type Stock,
} from "./catalog";
export type Node = Point & {
  id: number;
  count: number;
  until: number;
  dropped?: boolean;
};
export type Structure = Point & {
  id: number;
  hp: number;
  level: number;
  open: boolean;
  stock: Stock;
  due: number;
};
type Region = {
  nodes: Node[];
  base: Structure[];
  fog: number[];
  enemies: Enemy[];
  loot: Loot[];
  restored: boolean;
  record: boolean;
  powerUntil: number;
  explored: number[];
  darkness: number;
  settler: number;
  supply: Stock;
  marker?: Point;
};
const clamp = (n: number, max = 100) => Math.max(0, Math.min(max, n));
const near = (p: Point, q: Point, d = 60) => distance(p, q) < d;
const ids = [0, 1, 2, 3, 5, 6, 7, 8, 9, 10];
function region(z: number, seed: number, wild = false): Region {
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const nodes: Node[] = [],
    enemies: Enemy[] = [];
  for (let i = 0; i < 80; i++) {
    const p = safe(pos(45 + rand() * 1500, 45 + rand() * 1100));
    if (near(p, { x: 800, y: 630 }, 145)) continue;
    nodes.push({
      ...p,
      id: ids[i % 3 ? Math.floor(rand() * 10) : z],
      until: 0,
      count: 2,
    });
    if (z && i % 6 === 0)
      enemies.push(enemy(p, i % 12 === 0, (z + i / 6) % 10));
  }
  nodes.push({ x: 862, y: 580, id: z, count: 3, until: 0 });
  if (!wild && z % 2 === 1) enemies.push(boss(10 + Math.floor(z / 2)));
  return {
    nodes,
    enemies,
    loot: [],
    fog: [],
    base: [],
    restored: false,
    record: wild,
    powerUntil: 0,
    explored: [],
    darkness: 0,
    settler: -1,
    supply: {},
  };
}
function boss(id: number) {
  const e = enemy(pos(1270, 900), true, id);
  e.hp = e.maxHp = 200 + (id - 10) * 65;
  return e;
}
export const trader = pos(752, 622);
export const archive = pos(1200, 330);
export const mapCell = (p: Point) =>
  Math.floor(p.x / 100) + 16 * Math.floor(p.y / 100);
export class Campaign extends World {
  seed = Math.floor(Math.random() * 100000) + 1;
  zone = 0;
  chunk = 0;
  get area() {
    return this.chunk
      ? this.chunk > 0
        ? this.chunk + 9
        : this.chunk
      : this.zone;
  }
  hair = "#b8693f";
  style = 0;
  origin = 0;
  paint = "#d49037";
  cargo: Stock = {};
  profession = [0, 0, 0];
  trauma = 0;
  sick = 0;
  pulse = 0;
  survivor: Point | null = null;
  lastCast = 0;
  nextContract = 0;
  debris: (Point & { time: number }) | null = null;
  get ruin() {
    return obstacles.findIndex(
      (o) => o.kind === "ruin" && near(o, this.hero, 83),
    );
  }
  get load() {
    return this.current.base.filter((b) => [7, 16].includes(b.id)).length;
  }
  get generation() {
    return (
      (this.current.restored ? 4 : 0) +
      (this.current.powerUntil > this.time
        ? 3 * this.current.base.filter((b) => b.id === 6).length
        : 0) +
      (this.event === 6
        ? 3 * this.current.base.filter((b) => b.id === 26).length
        : 0)
    );
  }
  get street() {
    return this.current.darkness >= 60 && !this.current.restored;
  }
  cast() {
    if (this.level < 2 || this.time < this.pulse || this.charge < 15) return;
    this.charge -= 15;
    this.pulse = this.time + 25;
    this.lastCast = this.time;
    this.emit("power", this.hero);
    for (const e of this.enemies)
      if (near(e, this.hero, 185)) e.hit = 2 + this.skills[2] * 0.25;
  }
  rescue(invite: boolean) {
    if (!this.survivor || !near(this.hero, this.survivor)) return;
    this.survivor = null;
    this.rescued++;
    this.xp += 50;
    const i = this.zone % 5;
    this.reputation[i] += invite ? 3 : 1;
    this.reputation[(i + 2) % 5]--;
    if (invite) this.current.settler = i;
    else this.credits += 15;
  }
  search(path: number) {
    const i = this.ruin;
    if (i < 0 || this.current.explored.includes(i)) return;
    if (path === 1 && !this.pay({ 2: 1 })) return;
    this.current.explored.push(i);
    this.xp += 30;
    this.gain(
      path === 1
        ? 25 + ((this.zone + i) % 18) + 18 * Math.min(6, this.level - 1)
        : 1,
      path === 1 ? 1 : 4,
    );
    if (path === 0) this.survivor = safe(offset(this.hero, 38, 0));
    else this.enemies.push(enemy(offset(this.hero, 105, 1), true, 5));
  }

  regions: Record<number, Region> = {};
  name = "Echo";
  role = 0;
  scarf = "#e64b19";
  skin = "#ffdba1";
  xp = 0;
  skills = [0, 0, 0, 0];
  stock: Stock = { 0: 10, 1: 8, 2: 3, 3: 3, 4: 3, 5: 2, 6: 2 };
  gear = Array(6).fill(-1) as number[];
  wear: Stock = {};
  queue: { id: number; due: number }[] = [];
  vitals = {
    food: 100,
    water: 100,
    energy: 100,
    stamina: 100,
    cold: 0,
    rads: 0,
    fear: 0,
  };
  credits = 20;
  history: string[] = [];
  reputation = [0, 0, 0, 0, 0];
  pet = -1;
  vehicle = -1;
  riding = false;
  fuel = 0;

  uv = 0;
  lightTime = 0;
  radar = 0;
  event = -1;
  eventEnd = 0;
  nextEvent = 90;
  conquered: number[] = [];
  rescued = 0;
  seen: number[] = [];
  ending = -1;
  signal = false;
  build = -1;
  trail: Point[] = [];
  ghost: Point[] = [];
  deathAt = 0;
  message = "";
  expires = 0;
  lastHit: (Point & { time: number; amount: number }) | null = null;
  order: number[] = [];
  bar = [3, 4, 13, 15, 18, 20, 23, 2, 19];
  constructor() {
    super();
    this.regions[0] = {
      ...region(0, this.seed),
      enemies: this.enemies,
      loot: this.loot,
    };
  }
  get title() {
    return this.ending >= 0
      ? "Легенда|Legend"
      : this.conquered.length
        ? "Мисливець тіней|Shadow hunter"
        : this.signal
          ? "Зв’язківець|Signal keeper"
          : this.rescued
            ? "Рятівник|Rescuer"
            : "Вцілілий|Survivor";
  }
  finish(id: number) {
    if (
      !this.signal ||
      this.zone !== 9 ||
      this.chunk ||
      this.conquered.length !== 5 ||
      this.ending !== -1 ||
      !Number.isInteger(id) ||
      id < 0 ||
      id > 4
    )
      return false;
    this.ending = id;
    if (id === 0) {
      this.event = 6;
      this.eventEnd = this.nextEvent = Number.MAX_SAFE_INTEGER;
    }
    if (id === 1)
      for (const r of Object.values(this.regions)) r.restored = true;
    if (id === 2) {
      this.xp += 500;
      this.uv = Number.MAX_SAFE_INTEGER;
    }
    if (id === 3) {
      this.hp = 0;
      this.ghost = this.trail.slice();
    }
    if (id === 4) {
      this.seed += 137;
      this.travel(1, this.chunk + 1);
    }
    return true;
  }
  get current() {
    return this.regions[this.area];
  }
  get level() {
    return Math.floor(this.xp / 100) + 1;
  }
  get points() {
    return this.level - 1 - this.skills.reduce((a, b) => a + b, 0);
  }
  get weight() {
    return Object.entries(this.stock).reduce(
      (n, [k, v]) => n + v * (Number(k) >= 25 ? 2 : 0.5),
      0,
    );
  }
  get capacity() {
    return (
      35 +
      this.stat(1) * 8 +
      (this.pet === 3 ? 25 : 0) +
      (this.vehicle === 3 ? 65 : 0)
    );
  }
  stat(i: number) {
    const id = this.gear[i];
    return this.wear[id] > 0 ? bonus(id) : 0;
  }
  get power() {
    return (
      32 +
      (this.skills[0] >= 3 && this.swing > 0 ? 5 : 0) +
      this.skills[0] * 3 +
      this.stat(4) * 2 +
      (this.role === 3 ? 9 : 0) +
      (this.pet === 5 ? 6 : 0)
    );
  }
  get protection() {
    return (
      (this.skills[1] >= 3 && this.guard ? 2 : 0) +
      this.stat(0) +
      this.skills[1] +
      Number(this.pet === 1)
    );
  }
  get aggression() {
    return this.event === 0 ? 1.5 : 1;
  }
  get pace() {
    return (
      (this.riding ? [1.45, 2, 2.2, 1.7, 2.1, 2.4, 2.3][this.vehicle] : 1) *
      (this.trauma > 0 ? 0.82 : 1) *
      (this.role === 4 ? 1.2 : 1) *
      (1 + 0.045 * this.stat(2)) *
      (this.weight > this.capacity ? 0.55 : 1) *
      (this.vitals.energy < 10 ? 0.75 : 1)
    );
  }
  get powered() {
    return (
      this.event !== 1 && this.generation > 0 && this.load <= this.generation
    );
  }
  get bright() {
    return (
      this.ending === 1 ||
      this.event === 6 ||
      this.lightTime > this.time ||
      this.pet === 4 ||
      this.current.base.some(
        (b) =>
          near(b, this.hero, 128) &&
          (b.id === 0 || (b.id === 7 && this.powered)),
      ) ||
      (this.zone === 0 && near(this.hero, pos(729, 688), 75))
    );
  }
  get radius() {
    return this.event === 6
      ? 650
      : Math.max(
          48,
          (this.bright ? 265 : super.radius) +
            this.stat(3) * 19 +
            this.skills[2] * 20 -
            this.vitals.fear * 0.35 -
            (this.street ? 32 : 0) -
            (this.event === 0 ? 30 : 0),
        );
  }
  get target() {
    return (
      this.current.marker ??
      (this.zone === 0 && !this.signal
        ? super.target
        : !this.current.record
          ? archive
          : (this.enemies.find((e) => e.species >= 10) ?? beacon))
    );
  }
  get ready() {
    return !this.chunk && this.zone === 0 && !this.signal && super.ready;
  }
  get node() {
    return this.current.nodes.find(
      (n) => n.until <= this.time && near(n, this.hero, 44),
    );
  }
  get structure() {
    return this.current.base
      .filter((b) => near(b, this.hero, 55))
      .sort((a, b) => distance(a, this.hero) - distance(b, this.hero))[0];
  }
  get site() {
    return near(this.hero, trader, 38) || this.event === 8;
  }
  get document() {
    return near(this.hero, archive, 80) && !this.current.record;
  }
  get preview() {
    const p = offset(this.hero, 54, this.facing);
    return pos(Math.round(p.x / 32) * 32, Math.round(p.y / 32) * 32);
  }
  get canBuild() {
    const p = this.preview;
    return (
      this.build >= 0 &&
      !blocked(p, 19) &&
      !near(p, trader, 32) &&
      !near(p, pos(800, 630), 32) &&
      !near(p, this.hero, 26) &&
      !this.current.base.some((b) => near(p, b, 30)) &&
      !this.enemies.some((e) => near(e, p, 30)) &&
      !this.current.nodes.some((n) => near(n, p, 24)) &&
      !this.loot.some((n) => near(n, p, 26))
    );
  }
  canMove(p: Point) {
    return !this.current.base.some(
      (b) =>
        !b.open &&
        [1, 2, 19, 20, 21].includes(b.id) &&
        Math.abs(b.x - p.x) < 23 &&
        Math.abs(b.y - p.y) < 23,
    );
  }
  notice(text: string) {
    this.message = text;
    this.expires = this.time + 3;
  }
  gain(id: number, n = 1) {
    if (id === -1) this.bag.med += n;
    else if (id === -2) this.bag.cell += n;
    else {
      this.stock[id] = (this.stock[id] || 0) + n;
      if (!this.order.includes(id)) this.order.push(id);
    }
  }
  afford(cost: Stock) {
    return Object.entries(cost).every(([k, v]) => (this.stock[+k] || 0) >= v);
  }
  pay(cost: Stock) {
    if (!this.afford(cost)) return false;
    for (const [k, v] of Object.entries(cost)) this.gain(+k, -v);
    return true;
  }
  cost(id: number) {
    return {
      0: Math.ceil((2 + (id % 4)) / (this.role === 0 ? 2 : 1)),
      1: id > 4 ? 2 : 0,
    };
  }
  place() {
    if (!this.canBuild || !this.pay(this.cost(this.build))) return false;
    const placed: Structure = {
      ...this.preview,
      id: this.build,
      hp: 100,
      level: 1,
      stock: {},
      open: false,
      due: this.time + 35,
    };
    this.current.base.push(placed);
    this.profession[2]++;
    this.build = -1;
    this.xp += 12;
    this.emit("power", placed);
    return true;
  }
  station(id: number) {
    return (
      id < 0 ||
      this.current.base.some((b) => b.id === id && near(b, this.hero, 125))
    );
  }
  canCraft(i: number) {
    const r = recipes[i];
    return (
      !!r &&
      this.queue.length < 5 &&
      this.station(r.station) &&
      this.afford(r.cost) &&
      this.level > tier(r.id)
    );
  }
  craft(i: number) {
    if (!this.canCraft(i)) return false;
    const r = recipes[i];
    this.pay(r.cost);
    this.queue.push({
      id: r.id,
      due:
        (this.queue.at(-1)?.due ?? this.time) +
        Math.max(1, 2 - this.profession[1] * 0.04),
    });
    return true;
  }
  consume(id: number) {
    if (!this.stock[id]) return;
    const v = this.vitals;
    if (id >= 25) {
      if (this.wear[id] === 0) {
        if (!this.stock[20]) {
          this.notice("Потрібен ремонт|Repair required");
          return;
        }
        this.gain(20, -1);
        this.wear[id] = 100;
      }
      const i = slot(id);
      if (this.gear[i] >= 0) this.gain(this.gear[i]);
      this.gear[i] = id;
      this.wear[id] ??= 100;
    } else if ([3, 8, 10, 13].includes(id)) {
      v.food = clamp(v.food + (id === 13 ? 60 : 20));
      v.energy = clamp(v.energy + 15);
      if (id === 10) {
        v.rads += 7;
        this.sick = 20;
      }
    } else if (id === 4 || id === 9) {
      v.water = clamp(v.water + 45);
      if (id === 9) {
        v.rads += 12;
        this.sick = 40;
      }
    } else if (id === 15) v.rads = clamp(v.rads - 50);
    else if (id === 2) {
      this.charge = clamp(this.charge + 35);
      this.light = true;
    } else if (id === 18 || id === 21)
      this.lightTime = this.time + (id === 18 ? 90 : 30);
    else if (id === 19) {
      this.uv = this.time + 75;
      this.light = true;
      this.charge = clamp(this.charge + 25);
    } else if (id === 20) {
      const worn = this.gear.find((g) => this.wear[g] < 100);
      if (worn === undefined) return;
      this.wear[worn] = 100;
    } else if (id === 22) this.radar = this.time + 60;
    else if (id === 23) {
      this.sick = this.trauma = 0;
      this.hp = 100;
      v.fear = 0;
      v.energy = 100;
    } else if (id === 17) this.fuel += 80;
    else return;
    this.gain(id, -1);
    this.emit("take", this.hero);
  }
  use(k: Parameters<World["use"]>[0]) {
    const hp = this.hp;
    super.use(k);
    if (hp < this.hp) this.trauma = 0;
    if (hp < this.hp && this.role === 2) this.hp = clamp(this.hp + 30);
  }
  drop(id: number, n: number) {
    if (n > 0 && this.pay({ [id]: n }))
      this.current.nodes.unshift({
        ...this.hero,
        id,
        count: n,
        until: 0,
        dropped: true,
      });
  }
  transfer(b: Structure, id: number, take: boolean) {
    if (b.id !== 4 || !near(b, this.hero)) return;
    if (take) {
      if (!b.stock[id]) return;
      b.stock[id]--;
      this.gain(id);
    } else if (this.pay({ [id]: 1 })) b.stock[id] = (b.stock[id] || 0) + 1;
  }
  interact() {
    if (this.build >= 0) {
      if (!this.place()) this.notice("Зайнято|Blocked");
      return;
    }
    if (this.near || this.ready) {
      super.interact();
      return;
    }
    if (this.document) {
      this.current.record = true;
      this.xp += 60;
      this.gain(2, 3);
      this.notice("Архів відкрито • J|Archive unlocked • J");
      return;
    }
    const n = this.node;
    if (n) {
      const dropped = n.dropped;
      if (n.id === 10 && !dropped && this.swing <= 0) {
        this.notice("Вдар і натисни E|Strike then press E");
        return;
      }
      if (!dropped) this.profession[0]++;
      const qty =
        n.count * (dropped ? 1 : this.role === 7 ? 2 : 1) +
        (dropped ? 0 : Math.floor(Math.min(3, this.profession[0] / 12)));
      this.gain(n.id, qty);
      this.notice(
        names[n.id]
          .split("|")
          .map((s) => s + " +" + qty)
          .join("|"),
      );
      if (dropped || n.count > 3)
        this.current.nodes.splice(this.current.nodes.indexOf(n), 1);
      else n.until = this.time + 90;
      this.xp += dropped ? 0 : 8;
      this.emit("take", n);
      return;
    }
    const b = this.structure;
    if (!b) return;
    if ([2, 21].includes(b.id)) {
      if (b.open && near(b, this.hero, 34)) return;
      b.open = !b.open;
    }
    if (b.id === 3) {
      this.vitals.energy = 100;
      this.hp = clamp(this.hp + 25);
      this.vitals.food = clamp(this.vitals.food - 8);
    }
    if (b.id === 6 && this.pay({ 1: 1 }))
      this.current.powerUntil =
        Math.max(this.current.powerUntil, this.time) + 90;
    if (b.id === 16 && this.powered) this.charge = 100;
    if ([5, 8].includes(b.id) && b.due <= this.time) {
      this.gain(b.id === 5 ? 3 : 4, 2 * b.level);
      b.due = this.time + 35;
    }
  }
  travel(z: number, chunk = 0) {
    if (
      !zones[z] ||
      (z === this.zone && chunk === this.chunk) ||
      this.wave ||
      this.build >= 0 ||
      this.hp <= 0
    )
      return false;
    this.current.enemies = this.enemies;
    this.current.loot = this.loot;
    this.zone = z;
    this.chunk = chunk;
    this.survivor = null;
    this.regions[this.area] ??= region(
      z,
      (this.seed + z * 79 + Math.abs(chunk) * 997 + (chunk < 0 ? 47 : 0)) %
        2147483647,
      !!chunk,
    );
    this.enemies = this.current.enemies;
    this.loot = this.current.loot;
    this.hero = pos(800, 630);
    this.hurt = 2;
    this.trail = [];
    this.ghost = [];
    this.riding = false;
    if (!this.canMove(this.hero)) this.hero = safe(pos(800, 720));
    this.notice(chunk ? "Сектор " + chunk + "|Sector " + chunk : zones[z]);
    return true;
  }
  price(id: number) {
    return Math.max(
      2,
      Math.floor(
        (4 + (id % 7) + Math.max(0, tier(id)) * 7) *
          (this.event === 8 ? 0.65 : 1) *
          (this.zone === id ? 0.8 : 1) *
          (1 - clamp(this.current.supply[id] || 0, 6) * 0.04),
      ),
    );
  }
  trade(id: number, buy: boolean) {
    if (!this.site || !names[id]) return false;
    const price = this.price(id);
    if (buy) {
      if (this.credits < price) return false;
      this.credits -= price;
      this.gain(id);
    } else {
      if (!this.pay({ [id]: 1 })) return false;
      this.credits += Math.floor(price / 2);
    }
    this.current.supply[id] = (this.current.supply[id] || 0) + (buy ? -1 : 1);
    this.history.unshift(
      (buy ? "-" + price : "+" + Math.floor(price / 2)) + " CR · " + id,
    );
    this.history.length = Math.min(this.history.length, 30);
    return true;
  }
  struck(e: Enemy) {
    const extra =
      (this.role === 1 && e.hunter ? 12 : 0) + (this.uv > this.time ? 16 : 0);
    e.hp -= extra;
    this.lastHit = {
      x: e.x,
      y: e.y,
      time: this.time,
      amount: this.power + extra,
    };
    if (e.species >= 10 && e.hp <= e.maxHp / 2 && !e.phase) {
      e.phase = 1;
      this.charge = clamp(this.charge - 15);
      this.emit("growl", e);
    }
    const id = this.gear[4];
    if (this.wear[id]) this.wear[id]--;
    return e;
  }
  defeated(e: Enemy) {
    this.xp += e.species >= 10 ? 150 : 25;
    this.credits += 3;
    this.gain(1);
    if (e.species >= 10) {
      this.gain(2, 8);
      this.gain(25 + (e.species - 10) * 19);
      if (!this.conquered.includes(e.species)) this.conquered.push(e.species);
    }
    return e;
  }
  startEvent(id: number) {
    this.event = id;
    this.eventEnd = this.time + (id === 6 ? 60 : 40);
    this.nextEvent = this.time + 125;
    if (id === 3)
      this.current.nodes.unshift({
        ...safe(offset(this.hero, 75, 0)),
        id: 2,
        count: 7,
        until: 0,
      });
    if (id === 4) this.survivor = safe(offset(this.hero, 90, 1));
    if (id === 5)
      for (let i = 0; i < 5; i++)
        this.enemies.push(enemy(offset(this.hero, 160, i), true, 3));
    if (id === 9) this.enemies.push(boss(10 + (this.zone % 5)));
    this.notice(events[id]);
  }
  respawn() {
    if (this.hp > 0 || this.ending === 3) return;
    super.respawn();
    this.vitals = {
      food: 80,
      water: 80,
      energy: 80,
      stamina: 100,
      rads: 0,
      cold: 0,
      fear: 0,
    };
    this.riding = false;
    this.sick = this.trauma = 0;
  }
  tick(input: Input) {
    if (!this.hp || this.won) return;
    const v = this.vitals,
      hp = this.hp,
      second = Math.floor(this.time);
    const run = input.run && v.stamina > 3;
    if (this.light && this.role === 6)
      this.charge = Math.min(100, this.charge + step * 0.31);
    super.tick({ ...input, run, attack: input.attack && this.build < 0 });
    if (this.hp < hp) {
      if (hp - this.hp >= 20) this.trauma = 15;
      const id = this.gear[0];
      if (this.wear[id]) this.wear[id]--;
    }
    if (
      this.hp > 0 &&
      !this.wave &&
      Math.abs(this.hero.y - 630) < 76 &&
      ((this.hero.x < 14 && input.dx < 0) ||
        (this.hero.x > 1586 && input.dx > 0))
    ) {
      const dir = this.hero.x < 20 ? -1 : 1,
        c = this.chunk + dir;
      if (this.travel(c ? 1 + Math.abs((c * 37 + this.seed) % 9) : 0, c)) {
        this.hero = safe(pos(dir === 1 ? 43 : 1557, 630));
        return;
      }
    }
    if (this.won) {
      this.signal = true;
      this.current.restored = true;
      this.xp += 120;
    }
    if (Math.floor(this.time * 6) !== Math.floor((this.time - step) * 6)) {
      this.trail.push({ ...this.hero });
      if (this.trail.length > 36) this.trail.shift();
      const cell = mapCell(this.hero);
      if (!this.current.fog.includes(cell)) this.current.fog.push(cell);
    }
    if (this.current.marker && near(this.hero, this.current.marker, 38))
      delete this.current.marker;
    v.stamina = clamp(
      v.stamina + (run && this.walking ? -13 : 9 + this.skills[3]) * step,
    );
    if (this.riding && this.walking && this.vehicle > 0) {
      this.fuel = clamp(this.fuel - step, 500);
      if (!this.fuel) this.riding = false;
    }
    if (this.queue.length && this.queue[0].due <= this.time) {
      const r = this.queue.shift()!;
      this.profession[1]++;
      this.gain(r.id);
      this.xp += 15;
      this.emit("take", this.hero);
    }
    if (this.time >= this.eventEnd) this.event = -1;
    if (this.time >= this.nextEvent && !this.wave)
      this.startEvent(
        Math.floor((this.time - 90 + 0.01) / 125) % events.length,
      );
    if (second !== Math.floor(this.time)) {
      this.trauma = clamp(this.trauma - 1);
      this.sick = clamp(this.sick - 1);
      this.current.darkness = clamp(
        this.current.darkness + (this.powered || this.bright ? -2 : 1),
      );
      if (
        this.current.settler >= 0 &&
        near(this.hero, trader, 100) &&
        this.hp > 0
      ) {
        switch (this.current.settler) {
          case 0:
            this.hp = clamp(this.hp + 1);
            break;
          case 1:
            this.charge = clamp(this.charge + 1);
            break;
          case 2:
            v.food = clamp(v.food + 1);
            break;
          case 3:
            v.fear = clamp(v.fear - 2);
            break;
          case 4:
            v.rads = clamp(v.rads - 1);
        }
      }
      if (second % 180 === 179)
        for (const i of [3, 8, 10, 13]) if (this.stock[i]) this.gain(i, -1);
      v.food = clamp(v.food - 0.18);
      v.water = clamp(v.water - (this.sick ? 0.7 : 0.26));
      v.energy = clamp(v.energy - (run ? 0.21 : 0.09));
      v.fear = clamp(
        v.fear +
          (!this.light && !this.bright ? (this.origin === 0 ? 0.8 : 1) : -3),
        180,
      );
      v.cold = clamp(
        v.cold +
          ((this.zone === 7 || this.event === 7) && !this.bright
            ? 1 - this.stat(5) * 0.12
            : -2),
      );
      v.rads = clamp(
        v.rads +
          ((this.zone === 6 || this.event === 2) && this.role !== 5
            ? this.origin === 1
              ? 0.65
              : 1
            : 0),
      );
      if (v.fear >= 15 && second % 3 === 0)
        this.emit("growl", offset(this.hero, 180, second));
      if (v.fear >= 120 && v.fear < 121)
        this.enemies.push(enemy(offset(this.hero, 120, 2), true, 9));
      if (!v.water || !v.food || v.cold >= 95 || v.rads >= 95 || v.fear >= 180)
        this.hp = clamp(this.hp - 2);
      if (this.hp > 0 && this.current.restored && near(this.hero, beacon, 115))
        this.hp = clamp(this.hp + (this.origin === 2 ? 2 : 1));
      if (this.pet === 0 && second % 4 === 0) {
        const node = this.node;
        if (
          node &&
          !this.ready &&
          !this.near &&
          !this.document &&
          this.build < 0
        )
          this.interact();
      }
      for (const e of [...this.enemies]) {
        const d = distance(e, this.hero);
        if (d < 210 && !this.seen.includes(e.species))
          this.seen.push(e.species);
        if (e.species === 1 && d > 180 && d < 420 && this.trail.length) {
          e.home = { ...this.trail[0] };
        }
        if (d < 150) {
          if (e.species === 2) v.fear = clamp(v.fear + 6, 180);
          if (e.species === 4) v.energy = clamp(v.energy - 4);
          if (e.species === 8 && second % 4 === 0) this.emit("take", e);
          if (e.species === 9) this.charge = clamp(this.charge - 4);
          if (e.species === 7 && second % 9 === 0 && this.enemies.length < 24)
            this.enemies.push(enemy(e, false, 3));
          if (e.species >= 10 && second % 5 === 0) {
            const n = e.phase ? 2 : 1;
            if (e.species === 10) v.fear += 15 * n;
            if (e.species === 11) v.stamina = 0;
            if (e.species === 12 && this.enemies.length < 25)
              this.enemies.push(enemy(e, false, 3));
            if (e.species === 13) this.charge = clamp(this.charge - 20 * n);
            if (e.species === 14) this.hp = clamp(this.hp - 8 * n);
          }
        }
        const wall = this.current.base.find(
          (b) => near(b, e, 35) && [1, 2, 19, 20, 21].includes(b.id) && !b.open,
        );
        if (wall) {
          wall.hp -= 10;
          if (wall.hp <= 0) this.debris = { ...wall, time: this.time };
        }
      }
      this.current.base = this.current.base.filter((b) => b.hp > 0);
    }
    if (!this.hp) {
      this.ghost = this.trail.slice();
      this.deathAt = this.time;
    }
  }
  save() {
    this.current.enemies = this.enemies;
    this.current.loot = this.loot;
    return JSON.stringify({ version: 2, data: this }, (k, v) =>
      k === "routes" || k === "build" ? undefined : v,
    );
  }
  static load(raw: string) {
    const { version, data } = JSON.parse(raw);
    if (
      version !== 2 ||
      !data?.regions ||
      !zones[data.zone] ||
      !Array.isArray(data.enemies) ||
      !Number.isFinite(data.hero?.x)
    )
      throw Error("Invalid save");
    const w = new Campaign();
    for (const key of Object.keys(w))
      if (
        !["routes", "emit", "build"].includes(key) &&
        Object.hasOwn(data, key)
      )
        Reflect.set(w, key, data[key]);
    if (
      !w.current ||
      !Array.isArray(w.current.nodes) ||
      !Array.isArray(w.current.base) ||
      !Number.isFinite(w.hero.y)
    )
      throw Error("Invalid region");
    w.current.enemies = w.enemies;
    w.current.loot = w.loot;
    return w;
  }
}
