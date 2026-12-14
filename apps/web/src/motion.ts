import {
  type Campaign,
  type Point,
  type Cue,
  distance,
} from "@afterlight/core";
import { unit, type Volume, gold, cyan, cos, sin } from "./volume";

type Pose = Point & {
  stride: number;
  heading: number;
  speed: number;
  at: number;
};
type Burst = Point & { start: number; kind: Cue | "vanish" };
export class Motion {
  private poses = new WeakMap<Point, Pose>();
  private bursts: Burst[] = [];
  private built = new WeakMap<Point, number>();
  construction(p: Point, t: number) {
    return unit((t - (this.built.get(p) ?? -1)) / 0.34);
  }
  private openings = new WeakMap<Point, { value: number; at: number }>();
  private area = -Infinity;
  fall = 0;
  begin(w: Campaign, dt: number) {
    if (this.area !== w.area) {
      this.area = w.area;
      this.poses = new WeakMap();
      this.bursts = [];
    }
    this.fall = w.hp ? 0 : unit(this.fall + dt / 0.58);
  }
  pose(p: Point, t: number) {
    let state = this.poses.get(p);
    if (!state) {
      state = { x: p.x, y: p.y, stride: 0, heading: 0, speed: 0, at: t };
      this.poses.set(p, state);
    }
    const dt = t - state.at,
      d = distance(p, state);
    if (dt > 0) {
      if (d < 70 && dt < 0.25) {
        state.speed = d / dt;
        if (d > 0.01) {
          state.stride += d * 0.14;
          state.heading = Math.atan2(p.y - state.y, p.x - state.x);
        }
      } else state.speed = 0;
      state.x = p.x;
      state.y = p.y;
      state.at = t;
    }
    return state;
  }
  opening(p: Point, open: boolean, t: number) {
    const a = this.openings.get(p) ?? { at: t, value: Number(open) };
    const progress = Math.max(0, t - a.at) * 4.5;
    a.value = unit(a.value + (open ? progress : -progress));
    a.at = t;
    this.openings.set(p, a);
    return a.value * a.value * (3 - 2 * a.value);
  }
  cue(kind: Cue, p: Point, w: Campaign) {
    if (kind === "power" && "id" in p) this.built.set(p, w.time);
    if (kind === "swing" || kind === "growl") return;
    const vanish =
      kind === "hit" && "hp" in p && typeof p.hp === "number" && p.hp <= 0;
    this.bursts.push({
      x: p.x,
      y: p.y,
      start: w.time,
      kind: vanish ? "vanish" : kind,
    });
    if (this.bursts.length > 40) this.bursts.shift();
  }
  draw(v: Volume, w: Campaign) {
    this.bursts = this.bursts.filter((b) => {
      const k = b.kind,
        step = k === "step",
        power = k === "win" || k === "power",
        take = k === "take";
      const u =
        (w.time - b.start) /
        (step ? 0.32 : power || k === "vanish" ? 0.7 : 0.4);
      if (u >= 1) return false;
      const c = step
        ? 0x9da6aa
        : k === "hurt"
          ? 0xff5133
          : power || k === "dash"
            ? cyan
            : k === "vanish"
              ? 0xbf83ff
              : gold;
      const n = step ? 4 : power ? 24 : take ? 7 : 14;
      for (let j = 0; j < n; j++) {
        const a = (6.28 * j) / n,
          r = (step ? 9 : power ? 53 : 20) * u * (1 + cos(j * 17) * 0.4),
          size = (1 - u) * 3;
        v.box(
          j % 3 ? c : 0xfff5cd,
          b.x + cos(a) * r + (take ? (w.hero.x - b.x) * u : 0),
          (step ? 4 : 18) * sin(u * 3.14) +
            (step ? 1 : 9) +
            u * (k === "vanish" ? 32 : 0),
          b.y + sin(a) * r,
          size,
          size,
          size,
          a,
          u * 5,
          0,
          step ? 0 : 1,
        );
      }
      return true;
    });
    if (w.debris) {
      const u = w.time - w.debris.time;
      if (u >= 0 && u < 1)
        for (let i = 0; i < 24; i++) {
          const a = i * 2.4,
            r = u * (1 - 0.44 * u) * 60,
            size = (1 - u) * 6;
          v.box(
            i % 2 ? 0xbd875a : 0x7e919d,
            w.debris.x + cos(a) * r,
            Math.abs(sin(u * 6.28)) * (1 - u) * 31,
            w.debris.y + sin(a) * r,
            size,
            size,
            size * 0.6,
            a,
            u * 11,
          );
        }
    }
  }
}
