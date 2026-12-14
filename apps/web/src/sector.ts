import { Plane, Raycaster, Vector2, Vector3 } from "three";
import {
  type Campaign,
  type Point,
  archive,
  beacon,
  obstacles,
  trader,
  distance,
  angle,
} from "@afterlight/core";
import { Volume, sin, cos, cyan, gold, dark, steel } from "./volume";
import { Motion } from "./motion";
import { ground } from "./art";
import { person, companion, monster } from "./actors";
import { structure } from "./structures";
import { pickup, resource, obstacle } from "./objects";

const settler = { x: 730, y: 630 };
const plane = new Plane(new Vector3(0, 1, 0), 0);
const inclination = 0.856;

export class Sector extends Volume {
  motion = new Motion();
  yaw = 0;
  pitch = inclination;
  shake = 0;
  private area = NaN;
  private focus = new Vector3();
  private ray = new Raycaster();
  private hit = new Vector3();
  private projection = new Vector3();
  private markers: HTMLDivElement[] = [];
  private count = 0;
  private distance = 440;
  constructor(
    canvas: HTMLCanvasElement,
    private overlay: HTMLDivElement,
  ) {
    super(canvas);
  }
  orbit(dx: number, dy: number) {
    this.yaw -= dx * 0.007;
    this.pitch = Math.min(1.39, Math.max(0.52, this.pitch + dy * 0.006));
  }
  reset() {
    this.yaw = 0;
    this.pitch = inclination;
  }
  aim(w: Campaign, pointer: Vector2) {
    this.ray.setFromCamera(pointer, this.camera);
    const p = this.ray.ray.intersectPlane(plane, this.hit);
    return p ? Math.atan2(p.z - w.hero.y, p.x - w.hero.x) : w.facing;
  }
  follow(w: Campaign, dt: number, zoom: number) {
    const p = w.hero;
    const range =
      (435 / zoom) * Math.max(1, Math.min(1.64, 0.92 / this.camera.aspect));
    if (this.area !== w.area) {
      this.area = w.area;
      this.terrain(ground(w.zone));
      this.distance = range;
      this.focus.set(p.x, 12, p.y);
    }
    const f = 1 - Math.exp(-13 * dt);
    this.distance += (range - this.distance) * f;
    this.focus.x += (p.x - this.focus.x) * f;
    this.focus.z += (p.y - this.focus.z) * f;
    this.shake = Math.max(0, this.shake - dt * 18);
    const d = this.distance * cos(this.pitch);
    this.camera.position.set(
      this.focus.x + d * sin(this.yaw) + this.shake * sin(w.time * 135),
      this.focus.y + this.distance * sin(this.pitch),
      this.focus.z + d * cos(this.yaw) + this.shake * cos(w.time * 132),
    );
    this.camera.lookAt(this.focus);
    this.camera.updateMatrixWorld();
  }
  private screen(p: Point, h: number) {
    return this.projection.set(p.x, h, p.y).project(this.camera);
  }
  private mark(
    p: Point,
    h: number,
    label: string,
    color: string,
    rotation = 0,
  ) {
    const q = this.screen(p, h);
    if (Math.abs(q.x) > 1.06 || Math.abs(q.y) > 1.06 || q.z > 1) return;
    let el = this.markers[this.count];
    if (!el) {
      el = document.createElement("div");
      this.overlay.append(el);
      this.markers.push(el);
    }
    this.count++;
    el.hidden = false;
    el.classList.toggle("waypoint", label === "➤");
    if (el.textContent !== label) el.textContent = label;
    el.style.color = color;
    el.style.transform =
      "translate(" +
      (q.x + 1) * this.overlay.clientWidth * 0.5 +
      "px," +
      (1 - q.y) * this.overlay.clientHeight * 0.5 +
      "px) translate(-50%,-50%) rotate(" +
      rotation +
      "rad)";
  }
  private hints(w: Campaign) {
    const p = w.hero,
      target = w.wave
        ? w.enemies.slice().sort((a, b) => distance(a, p) - distance(b, p))[0]
        : w.target;
    if (target && distance(target, p) > 44) {
      const a = angle(p, target),
        r = Math.min(
          distance(target, p) - 18,
          this.distance * Math.min(0.21, this.camera.aspect * 0.22),
        );
      const q = { x: p.x + cos(a) * r, y: p.y + sin(a) * r };
      const start = this.screen(p, 4).clone(),
        delta = this.screen(q, 4).sub(start);
      this.mark(
        q,
        4,
        "➤",
        w.wave ? "#ff615c" : "#ffc45b",
        Math.atan2(-delta.y, delta.x * this.camera.aspect),
      );
    }
    if (w.lastHit && w.time - w.lastHit.time < 0.55)
      this.mark(
        w.lastHit,
        43 + (w.time - w.lastHit.time) * 48,
        "−" + w.lastHit.amount,
        "white",
      );
    for (let i = this.count; i < this.markers.length; i++)
      this.markers[i].hidden = true;
  }
  render(w: Campaign, fx: boolean) {
    const p = w.hero,
      t = w.time,
      m = this.motion,
      u = this.u,
      { box } = this,
      r = w.radius,
      sun = w.event === 6;
    this.begin(p, r);
    this.count = 0;
    if (w.uv > t) u.torch.value.set(0.69, 0.26, 1.3);
    else u.torch.value.set(1.12, 0.87, 0.45);
    u.torch.value.multiplyScalar(Number(w.light));
    u.dir.value.set(cos(w.facing), sin(w.facing));
    u.day.value = sun ? 1 : fx && w.zone === 4 && t % 12 < 0.14 ? 0.7 : 0;
    u.red.value =
      (w.event === 0 ? 0.6 : 0) + (w.hurt > 0 && w.hurt < 0.63 ? 0.74 : 0);
    if (sun) u.air.value.set(0.97, 0.73, 0.45);
    else if (w.zone === 7) u.air.value.set(0.14, 0.22, 0.32);
    else if (w.zone === 9 || w.vitals.fear > 90)
      u.air.value.set(0.114, 0.025, 0.11);
    else u.air.value.set(0.025, 0.064, 0.115);
    const visible = (o: Point) =>
      distance(o, p) < Math.min(950, r * 1.46 + 180);
    const cut = (o: Point, width: number, height: number) => {
      const x = o.x - p.x,
        z = o.y - p.y,
        depth = x * sin(this.yaw) + z * cos(this.yaw);
      return (
        depth > 0 &&
        Math.abs(x * cos(this.yaw) - z * sin(this.yaw)) < width + 9 &&
        depth * Math.tan(this.pitch) < height + width
      );
    };
    if (w.current.restored || w.wave)
      this.lamp(beacon.x, 33, beacon.y, 205, cyan, 1.18);
    for (const o of obstacles) {
      if (!visible(o)) continue;
      if (o.kind === "fire")
        this.lamp(o.x, 28, o.y, 138 + sin(t * 9) * 4, 0xff7118, 2.15);
      this.behindHero = cut(
        o,
        o.kind === "ruin" ? 62 : 23,
        o.kind === "tower"
          ? 103
          : o.kind === "tree"
            ? 85
            : o.kind === "ruin"
              ? 62
              : 0,
      );
      this.group(o.x, 0, o.y, 0, () => obstacle(this, w, o, fx));
      this.behindHero = false;
    }
    for (const n of w.current.nodes)
      if (n.until <= t && visible(n))
        this.group(n.x, 0, n.y, 0, () => resource(this, n, t));
    for (const l of w.loot)
      if (visible(l)) this.group(l.x, 0, l.y, 0, () => pickup(this, l, t));
    for (const b of w.current.base) {
      if (!visible(b)) continue;
      if (b.id === 0 || (b.id === 7 && w.powered))
        this.lamp(b.x, b.id ? 43 : 16, b.y, 135, 0xffad43, 2);
      this.behindHero = cut(b, 16, 38);
      this.group(b.x, 0, b.y, 0, () => structure(this, w, m, b, fx));
      this.behindHero = false;
    }
    if (w.build >= 0) {
      const q = w.preview;
      this.group(q.x, 0, q.y, 0, () =>
        structure(
          this,
          w,
          m,
          {
            ...q,
            id: w.build,
            open: false,
            hp: 100,
            level: 1,
            stock: {},
            due: t + 35,
          },
          false,
          true,
        ),
      );
    }
    if (!w.current.record && visible(archive)) {
      this.group(archive.x, 0, archive.y, 0, () => {
        this.shadow(30, 21);
        box(steel, 0, 13, 0, 23, 26, 17);
        box(dark, 0, 25, 0, 22, 15, 12, 0, -0.31);
        box(cyan, 0, 26, 6, 17, 10, 2, 0, -0.31, 0, 1);
        box(steel, 0, 26 + sin(t * 4) * 4, 8, 17, 1, 1);
        this.glow(cyan, 0, 28, 9, 26);
      });
      if (distance(archive, p) < r) this.mark(archive, 44, "X-17", "#6fffe8");
    }
    if (visible(trader)) {
      person(this, w, m, trader, "trader");
      if (distance(p, trader) < r) this.mark(trader, 44, "CR", "#ffce76");
      if (w.current.settler >= 0) person(this, w, m, settler, "settler");
    }
    if (w.survivor) {
      person(this, w, m, w.survivor, "lost");
      if (distance(p, w.survivor) < r)
        this.mark(w.survivor, 45, "!", "#ffcc62");
    }
    for (const e of w.enemies) {
      if (!visible(e) || (e.species === 6 && !w.light)) continue;
      if (e.species === 5 && distance(p, e) > 72)
        this.group(e.x, 0, e.y, 0, () =>
          pickup(this, { ...e, kind: "fuse" }, t),
        );
      else {
        monster(this, w, m, e);
        if (e.hp < e.maxHp && distance(p, e) < r + 34) {
          this.group(e.x, e.species >= 10 ? 83 : 43, e.y, this.yaw, () => {
            box(dark, 0, 0, 0, 26, 4, 3);
            const len = (24 * e.hp) / e.maxHp;
            box(0xff4b39, len / 2 - 12, 1, 1, len, 2.6, 2.6, 0, 0, 0, 1);
          });
        }
      }
    }
    if (w.ghost.length)
      person(this, w, m, w.ghost[Math.floor(t * 6) % w.ghost.length], "echo");
    if (w.pet >= 0) companion(this, w, m);
    this.finishBeamCasters();
    person(this, w, m, p, "hero");
    if (w.lastCast && t - w.lastCast < 0.6)
      this.ring(cyan, p.x, 2, p.y, (t - w.lastCast) * 620);
    if (fx) {
      m.draw(this, w);
      for (let i = 0; i < w.trail.length - 1; i++) {
        const a = w.trail[i],
          b = w.trail[i + 1];
        if (distance(a, b) > 1)
          box(
            0x202d36,
            a.x + (i % 2 ? 3 : -3),
            0.3,
            a.y,
            4,
            0.3,
            7,
            Math.PI / 2 - angle(a, b),
          );
      }
      this.weather(w);
    }
    this.hints(w);
    this.draw(fx);
  }
  private weather(w: Campaign) {
    const p = w.hero,
      t = w.time,
      snow = w.zone === 7;
    for (let i = 0; i < 860; i++) {
      const x = (i * 173) % 1600,
        z = (i * 419) % 1200;
      if (
        Math.hypot(p.x - x, p.y - z) > 380 ||
        Math.abs(x - 800) < 59 ||
        Math.abs(z - 630) < 58
      )
        continue;
      const wind = sin(t * 2 + i);
      for (let j = -1; j <= 1; j++)
        this.cone(
          j ? 0x55865a : 0x8d9c55,
          x + j * 3,
          3,
          z,
          3,
          6 + cos(i) * 4,
          2,
          i,
          0,
          j * 0.4 + 0.26 * wind,
        );
      if (i % 7 === 0) {
        this.rock(
          gold,
          x + wind * 8,
          15 + cos(t + i) * 6,
          z,
          1.7,
          1.7,
          1.7,
          t,
          0,
          0,
          1,
        );
        this.glow(0xffdf52, x + wind * 8, 15 + cos(t + i) * 6, z, 11);
      }
    }
    for (let i = 0; i < 14; i++) {
      const x = 108 + i * 103,
        z = 120 + ((i * 271) % 985);
      if (Math.hypot(p.x - x, p.y - z) > 330) continue;
      this.cyl(0x304758, x, 0.16, z, 50, 0.28, 22, i);
      this.ring(0x4e7a8a, x, 0.37, z, 1 + ((i * 0.3 + t) % 1) * 18, 0.3);
    }
    if (snow || w.zone % 2 === 0)
      for (let i = 0; i < 460; i++) {
        const x =
          ((i * 71 + t * (snow ? 9 : 41)) % 760) +
          Math.floor(
            (p.x + 380 - ((i * 71 + t * (snow ? 9 : 41)) % 760)) / 760,
          ) *
            760;
        const z =
          ((i * 131) % 620) +
          Math.floor((p.y + 310 - ((i * 131) % 620)) / 620) * 620;
        this.box(
          snow ? 0xf1ffff : 0x7597af,
          x,
          148 - ((i * 43 + t * (snow ? 24 : 189)) % 148),
          z,
          snow ? 1.6 : 0.43,
          snow ? 1.6 : 7,
          0.7,
          0,
          0.05,
          0.23,
          0.71,
        );
      }
  }
  destroy() {
    this.overlay.replaceChildren();
    this.dispose();
  }
}
