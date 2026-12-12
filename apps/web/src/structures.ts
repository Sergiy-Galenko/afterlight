import {
  type Campaign,
  type Structure,
  distance,
  recipes,
} from "@afterlight/core";
import {
  brush,
  type Canvas,
  frame,
  phase,
  ink,
  wood,
  ice,
  steel,
  gold,
  unit,
  cycle,
} from "./pixels";
import type { Motion } from "./motion";

export function structure(
  c: Canvas,
  b: Structure,
  w: Campaign,
  m: Motion,
  fx: boolean,
) {
  const { box, line, oval, flame, smoke, light, shine } = brush(c);
  const t = frame(w.time + phase(b)),
    s = Math.sin(t * 3),
    near = distance(b, w.hero) < 47;
  const on = w.powered,
    active =
      w.queue.length > 0 &&
      recipes.some((r) => r.id === w.queue[0].id && r.station === b.id);
  const plank = "#c28a56",
    brass = "#d6b071",
    rim = "#9db4bf",
    dark = "#243441";
  const paint = (
    x: number,
    y: number,
    W: number,
    H: number,
    col: string,
    edge: string,
  ) => {
    box(ink, x - 1, y - 1, W + 2, H + 2);
    box(col, x, y, W, H);
    box(edge, x, y, W, 2);
    box("#09162358", x, y + H - 3, W, 3);
  };
  const pole = (x: number, h: number) => {
    paint(x, -h, 5, h + 5, wood, plank);
    box("#663a31", x + 3, 3 - h, 2, h);
  };
  const fan = (x: number, y: number, r: number, speed: number) => {
    oval(ink, x, y, r + 1, r + 1);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + speed;
      line(
        steel,
        x,
        y,
        x + Math.cos(a) * (r - 1),
        y + Math.sin(a) * (r - 1),
        2,
      );
    }
    box(brass, x - 1, y - 1, 3, 3);
  };
  const table = () => {
    pole(-12, 8);
    pole(8, 8);
    paint(-15, -11, 30, 6, wood, plank);
  };
  const panel = () => {
    paint(-14, -17, 28, 22, dark, steel);
    box(steel, -12, -11, 24, 2);
    box(ink, -11, -6, 22, 7);
  };
  const bulb = (x: number, y: number, lit: boolean) => {
    const col = lit ? ice : "#693933";
    box(col, x, y, 3, 3);
    if (lit) light("#65ffee66", x, y, 7 + 2 * s);
  };
  const glint = (y: number) => shine(-11 + 22 * cycle(t * 0.42), y, t, brass);
  c.save();
  c.translate(b.x, b.y);
  const build = m.construction(b, w.time);
  if (fx && build < 1) {
    c.beginPath();
    c.rect(-29, 10 - 64 * build, 58, 64);
    c.clip();
  }
  oval("#030e18a8", 1, 4, 17, 6);
  switch (b.id) {
    case 0:
      for (let j = 0; j < 9; j++)
        box(
          j % 2 ? steel : dark,
          13 * Math.cos(j * 0.698) - 2,
          6 * Math.sin(j * 0.698) - 2,
          5,
          4,
        );
      line(wood, -9, 2, 6, -5, 4);
      line(plank, -8, -5, 8, 2, 3);
      if (fx) smoke(1, -12, t);
      flame(0, 0, t);
      break;
    case 1:
    case 19:
    case 20: {
      const h = b.id === 20 ? 12 : 24;
      for (let i = -14; i < 14; i += 6) if (b.id !== 20) pole(i, h);
      for (const x of [-16, 11]) pole(x, h + 2);
      for (const y of [0, 6 - h]) paint(-15, y, 30, 4, wood, plank);
      if (b.id === 19) {
        paint(-10, -20, 20, 14, "#275366", rim);
        box(plank, -1, -20, 2, 14);
        glint(-14);
      } else {
        line("#49654b", -12, -h, -8 + s * 2, 3 - h);
        box("#83a352", -9 + s * 2, 3 - h, 4, 2);
        glint(1);
      }
      break;
    }
    case 2:
    case 21: {
      const open = m.opening(b, b.open, w.time);
      pole(-16, 24);
      pole(11, 24);
      for (const side of [-1, 1]) {
        const width = Math.round(11 * (1 - open));
        if (!width) continue;
        const x = side === -1 ? -11 : 11 - width;
        paint(x, -21, width, 23, b.id === 2 ? wood : steel, brass);
        box(dark, x, -15, width, 3);
        box(dark, x, -3, width, 2);
      }
      bulb(-15, -21, b.open);
      shine(11, -23, t);
      break;
    }
    case 3:
      paint(-14, -18, 28, 23, wood, plank);
      paint(-12, -17, 24, 19, "#427282", "#65aaa9");
      box("#d4d3bd", -11, -16, 7, 16);
      box("#8fbbae", 0, -15, 2, 15);
      if (near) {
        const y = -18 - 12 * cycle(t * 0.63);
        box(ice, 4, y, 5, 1);
        line(ice, 8, y, 4, y + 4, 1);
        box(ice, 4, y + 4, 5, 1);
      } else glint(-15);
      break;
    case 4: {
      const lift = m.opening(b, near, w.time);
      paint(-13, -11, 26, 16, wood, plank);
      box(ink, -12, -10, 24, 7);
      box(gold, -9, -8, 17, 4);
      paint(-14, -17 - lift * 8, 28, 10 + 3 * lift, wood, plank);
      for (const x of [-10, 7]) box(brass, x, -15 - lift * 8, 3, 18 + lift * 8);
      box(gold, -2, -10 - lift * 8, 5, 6);
      shine(1, -10 - lift * 8, t);
      break;
    }
    case 5: {
      const growth = unit(1 - (b.due - w.time) / 35);
      paint(-15, -16, 30, 21, "#274541", "#6a9d8a");
      for (const x of [-10, 0, 10]) {
        const y = -2 - growth * 12;
        line("#70a64c", x, 2, x + s, y);
        box("#a4ca51", x + s - 3, y, 4, 3);
        box("#69a851", x + s + 1, y + 3, 4, 3);
        if (growth === 1) box("#ff6642", x - 1, y + 3, 3, 3);
      }
      box("#99fced36", -14, -17, 28, 17);
      for (const x of [-15, 14]) line(rim, x, -16, 0, -26);
      box(wood, -15, 1, 30, 4);
      shine(-6, -20, t);
      break;
    }
    case 6: {
      const running = w.current.powerUntil > w.time && w.event !== 1;
      if (running) c.translate(0, Math.round(Math.sin(t * 14)));
      paint(-14, -17, 28, 21, "#94562f", gold);
      paint(7, -24, 4, 8, dark, steel);
      fan(-5, -6, 8, running ? t * 9 : 0);
      bulb(6, -11, running);
      for (let j = 0; j < 3; j++) box(ink, 5, -5 + j * 3, 7, 2);
      if (running && fx) smoke(10, -24, t);
      break;
    }
    case 7:
      paint(-7, -2, 14, 7, dark, steel);
      paint(-2, -29, 4, 29, dark, rim);
      paint(-8, -34, 16, 13, on ? "#ffdc8b" : "#485564", steel);
      if (on) light("#ffb43ab0", 0, -28, 24 + s * 2);
      else glint(-34);
      break;
    case 8: {
      const level = unit(1 - (b.due - w.time) / 35);
      paint(-10, -17, 20, 21, "#36576b", rim);
      box("#5fbdd5", -6, 1 - level * 14, 12, level * 14);
      box("#98ecff", -6, 1 - level * 14, 12, 2);
      for (const x of [-14, 14]) line(steel, x, -26, 0, -17, 3);
      box(ice, 0, -18 + cycle(t * 2) * 6, 2, 3);
      break;
    }
    case 9:
    case 11:
    case 12:
    case 13:
    case 14:
    case 17:
    case 24:
      table();
      if (b.id === 9) {
        paint(-11, -16, 16, 4, steel, rim);
        line(plank, 8, -13, 4, -20 - (active ? 6 * s : s), 3);
        box(steel, 0, -21 - (active ? 6 * s : s), 10, 4);
        shine(-7, -17, t);
      }
      if (b.id === 11) {
        paint(-9, -21, 18, 10, steel, rim);
        oval("#402017", 0, -20, 8, 3);
        box("#e19245", -4 + s, -21, 5, 2);
        if (fx) smoke(0, -22, t);
      }
      if (b.id === 12 || b.id === 13) {
        for (const x of [-9, 5]) {
          paint(x, -21, 6, 9, b.id === 12 ? "#1c9689" : "#ae434c", rim);
          box(rim, x + 1, -25, 4, 4);
          box("#d7ffff", x + 2, -14 - cycle(t + x) * 6, 2, 2);
        }
        if (b.id === 13) {
          box("#ffede3", -3, -26, 7, 3);
          box("#ffede3", -1, -28, 3, 7);
          light("#ff463377", 0, -25, 10 + s * 2);
        }
      }
      if (b.id === 14 || b.id === 17) {
        paint(-10, -27, 20, 15, ink, steel);
        const col = b.id === 14 ? ice : "#b890ff";
        for (let i = 0; i < 7; i++)
          box(
            col,
            -7 + i * 2,
            -15,
            1,
            -(2 + Math.sin(i + t * 4) * 2 + (active ? 4 : 1)),
          );
        box(col, -7, -23 + cycle(t) * 9, 15, 1);
        light(col + "33", 0, -18, 14);
      }
      if (b.id === 24) {
        box("#dbd2b0", -11, -14, 11, 3);
        box(brass, 6, -18, 3, 6);
        flame(7, -18, t, 2);
      }
      break;
    case 10:
    case 15:
    case 16:
      panel();
      if (b.id === 10) {
        paint(-9, -30, 8, 15, dark, steel);
        if (fx) smoke(-5, -31, t);
        flame(0, 0, t, active ? 7 : 4);
        for (let i = -9; i < 10; i += 5) box(ink, i, -7, 2, 8);
      }
      if (b.id === 15) {
        fan(-5, -6, 6, t * 3);
        fan(6, -6, 5, -t * 4);
        bulb(9, -16, true);
      }
      if (b.id === 16) {
        for (let i = 0; i < 5; i++)
          box(on && i < cycle(t) * 6 ? ice : steel, i * 4 - 9, -6, 3, 6);
        bulb(-10, -15, on);
      }
      break;
    case 18:
    case 22:
      for (let i = 0; i < 5; i++)
        paint(
          -15,
          -10 + 4 * i,
          30,
          4,
          b.id === 18 ? steel : wood,
          b.id === 18 ? rim : plank,
        );
      glint(3);
      break;
    case 23:
      for (let i = 0; i < 6; i++)
        paint(-5 - i * 2, -24 + i * 5, 10 + i * 4, 5, "#654439", "#b67651");
      box("#8ccada", 12, -3 + cycle(t) * 14, 2, 3);
      glint(-18);
      break;
    case 25:
      pole(-9, 20);
      pole(5, 20);
      paint(-9, -20, 19, 8, wood, plank);
      paint(-10, -7, 21, 6, wood, plank);
      glint(-6);
      break;
    case 26:
      pole(-3, 12);
      paint(-15, -26, 30, 18, "#224678", rim);
      for (let x = -9; x < 15; x += 6) box("#5989aa", x, -25, 1, 16);
      box(rim, -15, -17, 30, 1);
      glint(-21);
      bulb(8, -6, w.event === 6);
  }
  if (b.level > 1)
    for (let j = 0; j < Math.min(b.level - 1, 5); j++)
      box(brass, -12 + 4 * j, 3, 2, 2);
  if (b.hp < 100 * b.level) {
    line(ink, -4, -12, 1, -6);
    line(ink, 1, -6, -2, -1);
    box("#ff5744", -14, -37, (28 * b.hp) / (100 * b.level), 2);
  }
  c.restore();
}
