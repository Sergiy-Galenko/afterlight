import {
  type Campaign,
  type Point,
  type Enemy,
  angle,
  distance,
  creatures,
} from "@afterlight/core";
import {
  brush,
  type Canvas,
  frame,
  phase,
  ink,
  ice,
  steel,
  gold,
  unit,
  cycle,
} from "./pixels";
import type { Motion } from "./motion";

const shades = [
  "#8975a8",
  "#b7474e",
  "#6c88eb",
  "#ed7948",
  "#48c6ab",
  "#e6c279",
  "#92b9e2",
  "#ad579f",
  "#e4d7c0",
  "#83c654",
  "#c894ff",
  "#ff9c44",
  "#de5794",
  "#789fb4",
  "#e35344",
];
function vehicle(
  c: Canvas,
  w: Campaign,
  stride: number,
  moving: boolean,
  left: boolean,
  fx: boolean,
) {
  const { box, line, oval, light, smoke } = brush(c),
    v = w.vehicle,
    t = frame(w.time),
    paint = w.paint;
  const length = [22, 26, 32, 42, 35, 23, 33][v];
  c.save();
  if (left) c.scale(-1, 1);
  if (v === 4) {
    const y = 2 * Math.sin(3 * t);
    for (let j = 0; j < 5; j++)
      box("#7acede", -32 + j * 12 + 4 * Math.sin(t * 4 + j), 6 + (j % 3), 9, 1);
    for (let j = 0; j < 5; j++)
      box(j ? paint : "#ffcf75", -30 + j, -8 + j * 3 + y, 64 - j * 4, 3);
    box(ink, -33, -14 + y, 8, 15);
    if (moving)
      for (let j = 0; j < 7; j++)
        box(
          "#e4fcff",
          -32 - cycle(j * 0.7 + t) * 23,
          4 + Math.sin(t * 9 + j) * 4,
          4,
          2,
        );
  } else {
    for (const x of [-length + 4, length - 4]) {
      oval(ink, x, 3, 9, 9);
      oval(steel, x, 3, 6, 6);
      oval("#233443", x, 3, 5, 5);
      for (let j = 0; j < 3; j++) {
        const a = stride * 0.79 + j * 2.094;
        line("#9ab5bf", x, 3, x + Math.cos(a) * 5, 3 + Math.sin(a) * 5, 1);
      }
      box("#d0e4d9", x - 1, 2, 3, 3);
    }
    if (v < 2) {
      line(paint, -length + 4, 1, -8, -10, 3);
      line(paint, -8, -10, 0, 1, 3);
      line(paint, 0, 1, length - 7, -10, 3);
      line(steel, length - 10, -16, length - 4, 2, 3);
      box(ink, -11, -12, 11, 3);
      box(steel, length - 14, -16, 7, 2);
      if (v === 1) {
        box(paint, -11, -8, 22, 8);
        box(steel, -26, -1, 22, 4);
        if (moving && fx) smoke(-27, 0, t, 3);
      }
    } else {
      box(ink, -length, -12, length * 2, 14);
      box(paint, -length + 1, -11, length * 2 - 2, 10);
      box("#fc6247", -length, -9, 4, 4);
      box("#ffe69d", length - 4, -10, 5, 4);
      light("#ffcb695c", length, -8, 22);
      if (v === 5) {
        for (let x = -19; x <= 19; x += 6) box("#784832", x, -10, 3, 9);
        box("#d89c59", -length, -14, length * 2, 4);
      } else {
        box(ink, -15, -23, 33, 14);
        box("#2f5663", -13, -21, 29, 10);
        line("#679caa", 9, -21, 16, -13);
        box(paint, -16, -24, 33, 3);
        box(steel, -length + 2, -4, length * 2 - 4, 2);
        if (v === 3) {
          box("#654133", -42, -25, 26, 16);
          for (let j = 0; j < 3; j++) box("#ae7e4e", -41, -24 + 5 * j, 24, 2);
        }
        if (v === 6) {
          box(ice, -19, -5, 39, 2);
          light("#46fff955", 2, 3, 27);
        } else if (moving && fx) smoke(-length, 2, t);
      }
    }
  }
  c.restore();
}

export function hero(
  c: Canvas,
  w: Campaign,
  m: Motion,
  fx: boolean,
  ghost = false,
) {
  const { box, line, oval, light } = brush(c),
    p = w.hero,
    pose = m.pose(p, w.time),
    t = frame(w.time, 20);
  const moving = pose.speed > 1,
    run = pose.speed > 150,
    face = w.facing,
    left = Math.cos(face) < 0;
  const sector = (Math.round((face * 4) / Math.PI) + 8) % 8,
    back = sector >= 5,
    profile = sector === 0 || sector === 4;
  const stride = moving ? Math.sin(pose.stride) : 0,
    lift = w.riding ? 7 : Math.round(Math.abs(stride) * (run ? 4 : 2));
  const breathe = Math.round(Math.sin(t * 3)),
    swing = unit(1 - w.swing / 0.38),
    strike = Math.sin(Math.PI * swing);
  const fall = ghost ? 0 : m.fall;
  const cloth = w.stat(0) ? "#607f8c" : "#465d73",
    hood = "#688298";
  c.save();
  c.translate(Math.round(p.x), Math.round(p.y));
  oval("#05121ca8", 0, 3, w.riding ? 28 : 15, 6);
  if (!ghost && w.riding)
    vehicle(c, w, pose.stride, moving, Math.cos(pose.heading) < 0, fx);
  if (left) c.scale(-1, 1);
  if (fall) c.rotate(fall * fall * 1.53);
  else if (w.dash > 0) c.rotate(0.52 * Math.sin((Math.PI * w.dash) / 0.16));
  else if (w.hurt > 0.4 && w.hurt < 0.63) c.rotate(-0.19);
  const stepX = Math.cos(pose.heading) * (left ? -1 : 1),
    stepY = Math.sin(pose.heading);
  for (const side of [-1, 1]) {
    const gait = stride * side,
      x = side * (profile ? 3 : 5) + gait * stepX * 7 - 4;
    const y =
      -5 + gait * stepY * 4 - Math.max(0, gait) * 4 - (w.riding ? 6 : 0);
    line("#1c2b40", side * 4 - 3, -12 - lift, x, y, 6);
    box(ink, x, y, 8, 7);
    box(w.stat(2) ? "#e3a755" : "#5c7083", x + 1, y, 6, 2);
  }
  c.translate((run ? 2 : 0) + strike * 3, -lift + breathe);
  // Scarf follows a delayed wave along its length.
  for (let i = 0; i < 9; i++) {
    const x = -7 - i * (moving ? 2.4 : 1.65),
      y =
        -24 +
        i * (moving ? 0.33 : 1) +
        Math.sin(t * (moving ? 12 : 5) - i * 0.68) * (1 + i * 0.19);
    box("#772a26", x, y, 4, 6);
    box(w.scarf, x, y, 4, 4);
    box("#ffcb7166", x, y, 3, 1);
  }
  box(ink, -11, -23, 22, 17);
  box(cloth, -9, -22, 18, 14);
  box("#233043", -6, -19, 12, 9);
  box(steel, -4, -18, 3, 7);
  for (const side of [-1, 1]) {
    const x = side * 11 - stride * side * (profile ? 6 : 2) - 3,
      y = -14 + side * stride * 3 - (w.guard ? 5 : 0) - strike * 3;
    line(ink, side * 8 - 3, -22, x, y, 7);
    line(cloth, side * 8 - 2, -21, x + 1, y, 5);
    box(w.stat(4) ? gold : w.skin, x + 1, y + 2, 5, 4);
  }
  box("#724633", -9, -10, 18, 3);
  box(gold, 0, -10, 4, 3);
  if (w.stat(1) || back) {
    box(ink, back ? -8 : -15, -23, back ? 16 : 7, 15);
    box("#91603c", back ? -7 : -14, -21, back ? 14 : 5, 10);
    box("#d29958", back ? -6 : -14, -20, back ? 12 : 5, 2);
  }
  c.translate(profile ? 2 : 0, -Math.round(Math.sin(t * 3 + 0.7) * 0.65));
  box(ink, -9, -38, 18, 18);
  box(ink, -12, -34, 24, 12);
  box(hood, -8, -37, 16, 4);
  box(cloth, -10, -33, 20, 11);
  box("#9cabb3", -5, -37, 10, 1);
  if (!back) {
    const x = profile ? -3 : sector === 2 ? -8 : -6;
    box(ink, x, -32, profile ? 14 : 16, 10);
    box(w.skin, x + 2, -27, profile ? 10 : 12, 3);
    const blink = cycle(t * 0.27) > 0.961;
    box(
      w.stat(3) ? ice : "#42d5db",
      x + 3,
      -29,
      profile ? 7 : 10,
      blink ? 1 : 3,
    );
    if (!profile) box(ink, x + 7, -30, 2, 4);
    if (!blink) light("#44edff50", x + 7, -28, 11);
  } else {
    box("#33475d", -7, -30, 14, 7);
    box(steel, 0, -35, 2, 10);
  }
  if (w.style) {
    box(w.hair, -10, -37, 20, 6);
    if (w.style === 1)
      for (const x of [-11, 8]) box(w.hair, x, -34, 4, 11 + breathe);
    else
      for (let i = 0; i < 6; i++) box(w.hair, i * 3 - 9, -40 - (i % 2), 3, 6);
  }
  box("#853431", -11, -23, 23, 6);
  box(w.scarf, -11, -24, 23, 4);
  box("#ffd48380", -9, -24, 12, 1);
  if (w.hurt > 0.44 && w.hurt < 0.63) box("#ff765a88", -10, -34, 21, 27);
  c.restore();
  if (fall) return;
  c.save();
  c.translate(p.x, p.y - 12 - lift);
  c.rotate(face);
  if (w.guard || w.swing > 0) {
    const end = w.guard ? 1.28 : -1.4 + 2.8 * unit(swing * 2.1);
    for (let j = 0; j < 3; j++) {
      c.strokeStyle = w.guard
        ? ["#5febff", "#39bcf878", "#48ffff33"][j]
        : ["#fff1bb", "#ffc360a6", "#ff903943"][j];
      c.lineWidth = 3 - j;
      c.beginPath();
      c.arc(
        0,
        0,
        (w.guard ? 27 : 61) - j * 5,
        w.guard ? -1.28 : Math.max(-1.4, end - 2.4 * (1 - swing)),
        end,
      );
      c.stroke();
    }
    c.rotate(w.guard ? Math.PI / 2 : end * (1 - unit((swing - 0.46) * 2)));
  }
  c.translate(strike * 8, 0);
  box("#774939", 11, -2, 10, 5);
  box(gold, 19, -5, 3, 11);
  box("#b6dce1", 22, -2, 22, 4);
  box("#fffbed", 24, -2, 22, 2);
  c.restore();
}

export function foe(c: Canvas, w: Campaign, e: Enemy, m: Motion) {
  const { box, line, oval, light, shine } = brush(c),
    pose = m.pose(e, w.time),
    id = e.species;
  const t = frame(w.time, 18) + phase(e.home),
    boss = id >= 10,
    color = e.hit > 0 ? "#ffddc7" : shades[id];
  const step = pose.speed > 2 ? Math.sin(pose.stride * 1.4) : 0;
  const floating = [2, 6, 10, 14].includes(id),
    a = angle(e, w.hero);
  const reach = unit((e.cd - 0.85) * 4),
    lunge = 7 * Math.sin(reach * Math.PI);
  c.save();
  c.translate(Math.round(e.x), Math.round(e.y));
  oval("#05091b99", 0, 1, boss ? 24 : 14, boss ? 8 : 5);
  if (boss) c.scale(1.65, 1.65);
  c.translate(
    lunge * Math.cos(a),
    lunge * Math.sin(a) -
      (floating ? 8 + 4 * Math.sin(t * 4) : Math.abs(step) * 2),
  );
  if (Math.cos(a) < 0) c.scale(-1, 1);
  if (e.hit > 0) c.translate(Math.sin(t * 33) * 2, -2);
  if (id === 6) c.globalAlpha = 0.7 + 0.2 * Math.sin(t * 4);
  if (id === 3) c.scale(1.2, 0.69);
  const body = id === 13 ? "#354962" : "#231a35";
  for (const side of [-1, 1]) {
    if (!floating) {
      box(ink, side * 6 - 4 + side * step * 4, -8, 7, 10 + step * side * 3);
      box(color, side * 6 - 3 + side * step * 4, -2 + step * side * 3, 6, 2);
    }
    if (id === 11) {
      const tail = Math.sin(t * 4 + side) * 3;
      for (let j = 0; j < 7; j++)
        box(
          j % 2 ? "#7d2535" : "#a12c43",
          side * (9 + j) + (tail * j) / 7 - 3,
          -21 + j * 3,
          7,
          4,
        );
      box(gold, side * 13 - 4, -21, 9, 4);
    }
    if (id === 13) {
      box(ink, side * 14 - 5, -23, 12, 15);
      box(steel, side * 14 - 4, -22, 10, 10);
      for (let k = 0; k < 3; k++)
        box(k < cycle(t) * 4 ? ice : ink, side * 14 - 2, -21 + k * 3, 6, 1);
    }
    if (id === 3 || id === 7 || id === 12) {
      for (let j = 0; j < 3; j++) {
        const bend = Math.sin(t * 8 + j * 2 + side) * 3;
        line(color, side * 7, -15, side * (13 + j * 2), -21 + j * 4 + bend);
        line(
          ink,
          side * (13 + j * 2),
          -21 + j * 4 + bend,
          side * (15 + j * 3) + step * 3,
          0,
          3,
        );
      }
    }
    if (floating)
      for (let i = 0; i < 3; i++)
        line(
          color,
          side * (3 + i * 3),
          -14,
          side * (i * 4 + Math.sin(t * 5 + i) * 4),
          -3 + 3 * Math.sin(t * 4 + i),
          2,
        );
    const handX = side * 13 + step * 3 + lunge,
      handY = -10 + side * 3 * step - lunge;
    line(body, side * 7, -20, handX, handY, 5);
    box(color, handX, handY, 5, 4);
    for (let i = 0; i < 2; i++)
      box("#ffdcc2", handX + i * 3, handY + 3, 2, 4 + reach * 3);
  }
  box(ink, -10, -22, 21, 18);
  box(body, -8, -20, 17, 14);
  for (let j = 0; j < 3; j++) box(color, -5 + j, -16 + j * 4, 11 - j, 1);
  const bob = Math.round(Math.sin(t * 4) * 1.4);
  c.translate(1, bob);
  if (id === 14) {
    const pulse = 1.5 * Math.sin(t * 5);
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6 + t * (e.phase ? 2 : 0.65),
        size = 19 + pulse + (j % 3);
      line(
        color,
        Math.cos(a) * 12,
        -20 + Math.sin(a) * 12,
        Math.cos(a) * size,
        -20 + Math.sin(a) * size,
        2,
      );
    }
    oval("#ffbe58", 0, -20, 15, 15);
    oval("#0f0a22", 0, -20, 13, 13);
    light("#ff571533", 0, -20, 27);
    oval("#ff673e", Math.sin(t) * 4, -20, 3 + Math.sin(t * 6), 8);
  } else if (id === 10) {
    oval(color, 0, -22, 15, 13);
    oval(ink, 0, -22, 13, 11);
    oval(
      e.phase ? "#ff5d37" : "#ffe292",
      2,
      -22,
      10,
      Math.max(1, 6 + Math.sin(t * 4) * 3),
    );
    box(ink, 2, -28, 3, 13);
    for (let i = 0; i < 9; i++) {
      const v = i * 0.698 + t * (e.phase ? 3 : 1);
      box(color, Math.cos(v) * 18, -22 + Math.sin(v) * 16, 3, 3);
    }
  } else {
    for (const side of [-1, 1]) {
      const h = id === 1 || id === 9 || id === 11 ? 13 : 6;
      line(color, side * 7, -25, side * (10 + Math.sin(t * 3) * 2), -25 - h, 3);
    }
    box(ink, -11, -28, 23, 12);
    box(color, -9, -29, 19, 10);
    box(body, -8, -25, 17, 8);
    if (id === 12)
      for (let j = 0; j < 5; j++) {
        const h = Math.sin(j + t * 4) * 3;
        box("#d395de", j * 5 - 11, -35 + h, 4, 6);
        box("#8c2f83", j * 5 - 10, -34 + h, 2, 3);
      }
    if (id === 5) box(gold, -12, -29, 25, 4);
    if (id === 8) box("#cbc5ad", -9, -28, 18, 6);
    if (id === 13) {
      box(steel, -13, -32, 26, 6);
      box(ice, -8, -23, 15, 3);
    }
    if (id === 11)
      for (let i = -1; i <= 1; i++)
        box(gold, i * 6 - 2, -36 - Math.abs(i) * 3, 4, 10);
    const eyes = cycle(t * 0.4) < 0.04 ? 1 : 3;
    for (const x of [-5, 3]) box(e.phase ? gold : "#ff4055", x, -24, 5, eyes);
    for (let i = -1; i <= 1; i++) box("#ffdac2", i * 4, -18, 2, 2 + reach * 4);
    if (id === 4 || id === 9)
      line("#cb3c61", 2, -17, 2 + Math.sin(t * 6) * 4, -8 + reach * 5);
  }
  if (id === 13) {
    box(ink, -5, -17, 11, 10);
    box(ice, -4, -15, 9, 2);
    box("#fe734c", Math.sin(t * 5) * 3, -12, 3, 3);
  }
  if (id === 2 || id === 6 || e.hit > 0)
    shine(Math.cos(t * 3) * 13, -35, t, ice);
  light(e.phase ? "#ff7021a0" : "#ff134554", 2, -22, 15 + 3 * Math.sin(t * 4));
  c.restore();
  const y = e.y - (boss ? 93 : floating ? 58 : 44);
  if (boss) {
    c.fillStyle = "#ffcc91";
    c.font = "bold 11px sans-serif";
    c.textAlign = "center";
    c.fillText(creatures[id] + " " + e.hp, e.x, y - 4);
  }
  if (e.hp < e.maxHp) {
    box("#180916", e.x - 14, y, 28, 3);
    box("#f45b55", e.x - 14, y, (28 * e.hp) / e.maxHp, 3);
  }
}

export function npc(
  c: Canvas,
  w: Campaign,
  p: Point,
  role: "merchant" | "settler" | "lost",
) {
  const { box, line, oval, light } = brush(c),
    t = frame(w.time + phase(p));
  const near = distance(w.hero, p) < 75,
    dy = Math.round(Math.sin(t * 3)),
    coat =
      role === "merchant" ? "#328477" : role === "lost" ? "#bc673c" : "#626fab";
  c.save();
  c.translate(p.x, p.y);
  oval("#07111d88", 0, 2, 13, 5);
  for (const x of [-8, 2]) box(ink, x, -9, 6, 12);
  c.translate(0, dy);
  if (p.x > w.hero.x) c.scale(-1, 1);
  box(ink, -10, -24, 20, 19);
  box(coat, -9, -23, 18, 17);
  box("#203443", -2, -21, 3, 15);
  box("#885534", -9, -12, 18, 3);
  box(gold, 0, -12, 3, 3);
  const wave = near || role === "lost" || cycle(t * 0.18) < 0.17;
  const x = wave ? 13 + Math.sin(t * 9) * 3 : 11,
    y = wave ? -30 : -13;
  line(coat, 7, -21, x, y, 4);
  box("#f7bc88", x, y, 4, 4);
  box(ink, -9, -34, 19, 14);
  box("#eed0a9", -6, -30, 14, 8);
  box(ink, 1, -28, 7, cycle(t * 0.33) < 0.05 ? 1 : 3);
  box(coat, -9, -36, 18, 6);
  box("#233744", -9, -32, 22, 3);
  if (role === "merchant") {
    box("#283849", -7, -24, 17, 4);
    box(ice, 2, -28, 6, 2);
    light("#52ffda55", 4, -27, 11);
  }
  box("#a86a39", -12, -21, 6, 13);
  c.restore();
  c.fillStyle = "#aaffe3";
  c.font = "bold 10px monospace";
  c.textAlign = "center";
  if (role !== "settler")
    c.fillText(role === "merchant" ? "CR" : "!", p.x, p.y - 42 + dy);
}
export function companion(c: Canvas, w: Campaign, m: Motion) {
  const { box, line, oval, light } = brush(c),
    id = w.pet,
    t = frame(w.time, 18),
    p = w.trail.at(-3) ?? w.hero;
  const heroPose = m.pose(w.hero, w.time),
    walk = heroPose.speed > 0 ? Math.sin(heroPose.stride * 1.5) : 0;
  const air = id === 2 || id === 4,
    body = ["#c4894c", "#eadac6", "#384a68", "#8896a9", "#68ddd9", "#ad5eb0"][
      id
    ];
  c.save();
  c.translate(Math.round(p.x - 24), Math.round(p.y + 4));
  oval("#080e1b77", 0, 1, 10, 4);
  if (Math.cos(heroPose.heading) < 0) c.scale(-1, 1);
  c.translate(0, air ? -26 + 3 * Math.sin(t * 5) : -Math.abs(walk) * 2);
  for (const side of [-1, 1]) {
    if (!air)
      box(ink, side * 6 - 2 + side * walk * 3, -5, 4, 7 + walk * side * 2);
    if (id === 4) {
      box(steel, side * 9 - 5, -13, 10, 3);
      box(ice, side * 10 - 5, -16, 6 + Math.sin(t * 22) * 5, 2);
    }
    if (id === 2) {
      line(body, 0, -9, side * 13, -10 + Math.sin(t * 10) * 8, 4);
      line(
        ink,
        side * 13,
        -10 + Math.sin(t * 10) * 8,
        side * 17,
        -7 + Math.sin(t * 10) * 10,
      );
    }
  }
  if (!air && id !== 3) {
    line(body, -7, -8, -13, -11 + Math.sin(t * 6) * 3, 3);
    line(
      body,
      -13,
      -11 + Math.sin(t * 6) * 3,
      -16,
      -15 + Math.cos(t * 6) * 3,
      2,
    );
  }
  box(ink, -9, -13, 18, 10);
  box(body, -8, -12, 16, 7);
  if (id === 4 || id === 3) {
    box(ink, -6, -11, 12, 5);
    box(ice, Math.sin(t * 4) * 4 - 2, -10, 4, 3);
    light("#3efff988", 0, -8, id === 4 ? 30 : 12);
  } else {
    const dy = Math.round(Math.sin(t * 4));
    box(body, 3, -18 + dy, 10, 10);
    box(ink, 9, -15 + dy, 3, 3);
    if (id === 2) box(gold, 12, -13 + dy, 5, 2);
    else {
      box(body, 3, -22 + dy, 3, id === 0 ? 10 : 5);
      box(body, 10, -21 + dy, 3, 4);
      box(id === 5 ? ice : "#eb5732", 3, -10 + dy, 9, 2);
    }
  }
  c.restore();
}
