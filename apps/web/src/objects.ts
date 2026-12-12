import {
  type Campaign,
  type Loot,
  type Node,
  type Point,
  distance,
  rarity,
  slot,
  resources,
  tier,
} from "@afterlight/core";
import {
  type Canvas,
  brush,
  cycle,
  frame,
  phase,
  ink,
  steel,
  gold,
  ice,
  wood,
} from "./pixels";

export function resource(c: Canvas, w: Campaign, n: Node) {
  const { box, line, oval, light, shine, flame } = brush(c),
    id = n.id,
    t = frame(w.time + phase(n)),
    s = Math.sin(t * 3);
  c.save();
  c.translate(Math.round(n.x), Math.round(n.y));
  oval("#06132499", 0, 2, 10, 4);
  if (id >= resources.length) {
    const col = rarity[tier(id)] ?? gold;
    const v = Math.floor(((id - resources.length) % 18) / 6);
    c.translate(0, Math.round(2 * s) - 4);
    light(col + "66", 0, -6, 16 + 3 * s);
    switch (slot(id)) {
      case 0:
        box(ink, -7, -12, 14, 16);
        box(col, -9, -12, 18, 5);
        box(steel, -5, -9, 10, 11);
        box(ink, -3, -12, 6, 4);
        for (let j = 0; j <= v; j++) box(col, -4, -5 + j * 3, 8, 1);
        break;
      case 1:
        box(ink, -9, -12, 18, 16);
        box(wood, -7, -10, 14, 13);
        box(col, -6, -6, 12, 2);
        box(gold, -2, -6, 4, 4);
        for (let j = 0; j < v; j++) box(col, j ? 7 : -10, -5, 3, 7);
        break;
      case 2:
      case 4:
        for (const x of [-8, 1]) {
          box(ink, x, -10, 7, 13);
          box(col, x + 1, -9, 5, 5 + v);
          box(steel, x + 1, -3, slot(id) === 2 ? 9 : 5, 5);
        }
        break;
      case 3:
        box(ink, -11, -10, 22, 10);
        for (const x of [-9, 2]) {
          box(col, x, -8, 7, 6);
          box(ice, x + cycle(t) * 5, -7, 2, 3);
        }
        break;
      case 5:
        for (let i = 0; i < 8; i++)
          box(
            i % 3 ? col : steel,
            -7 + i * 2,
            -10 + Math.sin(i * 0.6 + t * 4) * 3,
            3,
            6 + v * 2,
          );
    }
    shine(6, -11, t);
  } else if (id > 10) {
    const color = rarity[tier(id)] ?? gold;
    box(ink, -9, -10, 18, 14);
    box("#614835", -8, -8, 16, 10);
    box(color, -8, -9, 16, 3);
    box("#ceb28e", -2, -10, 4, 8);
    shine(0, -9, t);
    if (id === 18 || id === 21) flame(0, -11, t, 3);
    if ([11, 19, 22, 24].includes(id)) {
      const color = id === 19 ? "#9986ff" : ice;
      box(color, -7 + cycle(t) * 12, -8, 3, 3);
      light(color + "99", 0, -6, 18 + 4 * s);
    }
    if ([13, 15, 17, 23].includes(id)) {
      box(id === 17 ? gold : ice, 3, -15, 5, 7);
      box("#f6ffff", 4, -15 + cycle(t) * 4, 2, 2);
    }
    if (n.count > 3) light(color + "77", 0, -6, 20 + 4 * s);
  } else
    switch (id) {
      case 0:
        for (const [x, y] of [
          [-10, -5],
          [-8, 0],
          [-5, -10],
        ]) {
          box("#492e26", x, y, 16, 6);
          box(wood, x + 1, y, 13, 4);
          box("#deb076", x + 11, y, 5, 5);
          box("#99663f", x + 13, y + 1, 2, 2);
        }
        line("#456739", -1, -8, 5 + s * 3, -15);
        box("#87a559", 5 + s * 3, -15, 5, 2);
        shine(8, -6, t);
        break;
      case 1:
      case 7:
        for (const [x, y] of [
          [-10, -6],
          [2, -8],
          [-5, -11],
        ]) {
          box(ink, x, y, 9, 9);
          box(id === 1 ? steel : "#936551", x, y, 8, 6);
          box(id === 1 ? "#becad4" : "#e8a36e", x + 1, y, 6, 2);
          if (id === 1) box("#29374a", x + 2, y + 2, 4, 3);
        }
        shine(4, -8, t);
        shine(-6, -6, t + 1);
        break;
      case 2:
        light("#5cfdec70", 0, -6, 22 + 3 * s);
        for (let x = -1; x <= 1; x++) {
          const y = -11 - (x ? 0 : 7) + Math.sin(t * 3 + x);
          for (let j = 0; j < 5; j++)
            box(
              j < 2 ? "#97fff6" : "#2eb9bd",
              x * 6 - 2 + j * 0.4,
              y + j * 3,
              3 + Math.sin(j * 0.72) * 2,
              3,
            );
        }
        shine(1, -18 + s, t, ice);
        break;
      case 3:
      case 6:
        for (let j = -2; j <= 2; j++) {
          const x = j * 4 + s * 2,
            y = -12 + j * j * 1.8;
          line("#489063", j * 2, 1, x, y, 2);
          box("#8cbb6d", x - 2, y, 5, 3);
          box(id === 3 ? "#ed4658" : "#e3db97", x - 1, y - 2, 3, 3);
        }
        break;
      case 4:
        box("#18426a", -5, -13, 10, 15);
        box("#5aabe9", -4, -8 + s, 8, 8 - s);
        box("#ccefff", -3, -12, 2, 9);
        box("#e7e4cd", -3, -16, 6, 3);
        shine(-4, -11, t);
        break;
      case 5:
        for (let j = 0; j < 3; j++) {
          box(j % 2 ? "#b9a088" : "#e6d8ae", -8 + j, -3 - j * 4, 16, 4);
          box("#756764", -5 + j, -3 - j * 4, 7, 1);
        }
        line("#d9cab4", 6, -10, 10 + s * 2, -5, 3);
        break;
      case 8:
      case 9: {
        oval("#0d2c3e", 0, 0, 23, 12);
        oval("#215471", 0, -2, 21, 9);
        for (let j = 0; j < 3; j++) {
          const u = cycle(0.7 * t + j / 3);
          c.strokeStyle = "rgba(165,237,245," + (1 - u) * 0.75 + ")";
          c.lineWidth = 1;
          c.beginPath();
          c.ellipse(0, -2, 19 * u, 8 * u, 0, 0, 7);
          c.stroke();
        }
        if (id === 8) {
          const x = 8 * Math.sin(t * 2);
          box("#8cd6c9", x - 4, -4, 9, 4);
          box("#4d9eb7", x - 6 + s * 2, -5, 3, 6);
          box(ink, x + 2, -4, 2, 2);
        }
        break;
      }
      case 10:
        box("#996d52", -8, -10, 14, 9);
        box("#71432e", 0, -16 + s, 10, 10);
        for (let j = 0; j < 2; j++)
          box("#c68a5a", j * 6, -24 + s + j * 2, 3, 11);
        box(ink, 7, -13 + s, 2, 2);
        box("#efd8b8", -11, -11 + s * 2, 5, 5);
        box(ink, -6, -2, 5, 5);
        break;
    }
  c.restore();
}
export function pickup(c: Canvas, w: Campaign, l: Loot) {
  const { box, line, light, shine, oval } = brush(c),
    t = frame(w.time + phase(l), 20);
  const color = l.kind === "fuse" ? gold : l.kind === "med" ? "#ff635b" : ice;
  c.save();
  c.translate(Math.round(l.x), Math.round(l.y));
  oval("#07132099", 0, 4, 10 + Math.sin(t * 3), 3);
  c.translate(0, Math.round(2.5 * Math.sin(t * 3)));
  light(color + "66", 0, -5, 32 + Math.sin(t * 3) * 4);
  box(ink, -10, -12, 20, 17);
  if (l.kind === "med") {
    box(color, -9, -10, 18, 13);
    box("#fff9dd", -2, -9, 4, 11);
    box("#fff9dd", -6, -6, 12, 4);
    box(steel, -5, -14, 10, 2);
  } else if (l.kind === "cell") {
    box(steel, -5, -15, 10, 3);
    for (let i = 0; i < 4; i++)
      box(i <= cycle(t * 0.75) * 5 ? color : "#245b62", -7 + i * 4, -9, 3, 10);
  } else {
    box("#6c4332", -9, -9, 18, 11);
    for (const x of [-8, 5]) box("#ffde96", x, -11, 4, 15);
    line(color, -4, -3, 0, -5 + Math.sin(t * 10) * 3);
    line(color, 0, -5 + Math.sin(t * 10) * 3, 4, -4);
  }
  shine(6, -11, t);
  c.restore();
}
export function terminal(c: Canvas, w: Campaign, q: Point) {
  const { box, light } = brush(c),
    t = frame(w.time),
    near = distance(q, w.hero) < 85;
  c.save();
  c.translate(q.x, q.y);
  box(ink, -14, -28, 28, 32);
  box(steel, -12, -26, 24, 23);
  box("#042c38", -10, -24, 20, 15);
  for (let i = 0; i < 4; i++)
    box(ice, -8, -22 + i * 3, Math.round(9 + 6 * Math.sin(i + t * 4)), 1);
  box("#fff", -9, -23 + cycle(t) * 12, 18, 1);
  box(gold, -10, -6, 4, 2);
  light("#2bffd755", 0, -15, near ? 36 : 20);
  c.fillStyle = ice;
  c.textAlign = "center";
  c.font = "bold 10px monospace";
  c.fillText("X-17", 0, -34);
  c.restore();
}
