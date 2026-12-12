import {
  type Campaign,
  type Point,
  type Cue,
  distance,
} from "@afterlight/core";
import { brush, unit, type Canvas, ice, gold } from "./pixels";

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
  draw(c: Canvas, w: Campaign) {
    const { box, light } = brush(c);
    const alpha = c.globalAlpha;
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i],
        k = b.kind,
        step = k === "step",
        take = k === "take",
        power = k === "power" || k === "win";
      const u =
        (w.time - b.start) /
        (step ? 0.32 : power || k === "vanish" ? 0.7 : 0.4);
      if (u >= 1) {
        this.bursts.splice(i, 1);
        continue;
      }
      const x = b.x + (take ? (w.hero.x - b.x) * u : 0),
        y = b.y - (step ? 0 : take ? 20 * u : 12);
      const color = step
        ? w.zone === 7
          ? "#d5eeff"
          : "#a5b1a7"
        : k === "hurt"
          ? "#ff663b"
          : power || k === "dash"
            ? ice
            : k === "vanish"
              ? "#ce83ff"
              : gold;
      c.globalAlpha = alpha * (1 - u);
      if (!step) light(color + "88", x, y, 24);
      const count = step ? 4 : power ? 24 : take ? 7 : 14;
      for (let j = 0; j < count; j++) {
        const a = (2 * Math.PI * j) / count,
          r =
            (step ? 10 : take ? 14 : power ? 58 : 24) *
            (1 - (1 - u) ** 3) *
            (0.65 + 0.35 * Math.cos(j * 17));
        const X = x + r * Math.cos(a),
          Y =
            y +
            r * Math.sin(a) * (step ? 0.3 : 1) +
            (k === "vanish"
              ? -28 * u
              : take
                ? -Math.sin(u * Math.PI) * 15
                : step
                  ? -u * 6
                  : 14 * u * u);
        box(j % 3 ? color : "#fff5cd", X, Y, 2 + (j % 2), 2 + (j % 3));
      }
    }
    c.globalAlpha = alpha;
  }
}
