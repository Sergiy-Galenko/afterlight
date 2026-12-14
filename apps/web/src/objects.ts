import {
  type Campaign,
  type Node,
  type Loot,
  obstacles,
  rarity,
  slot,
  tier,
} from "@afterlight/core";
import {
  type Volume,
  hex,
  sin,
  cos,
  cyan,
  gold,
  dark,
  steel,
  light,
  wood,
} from "./volume";
import { vehicle } from "./actors";
import { fire } from "./structures";

export function obstacle(
  v: Volume,
  w: Campaign,
  o: (typeof obstacles)[number],
  fx: boolean,
) {
  const t = w.time,
    { box, cyl, rock, cone } = v,
    z = w.zone;
  v.shadow(o.w * 2.8, o.h * 2.8);
  switch (o.kind) {
    case "car":
      v.group(0, 0, 0, 1.34, () => vehicle(v, 2, 0xbf5433, t, true), 1.12);
      break;
    case "fire":
      cyl(0x9b3a21, 0, 9, 0, 17, 18, 17);
      for (const y of [3, 13, 18]) cyl(dark, 0, y, 0, 18, 2, 18);
      v.group(0, 18, 0, 0, () => fire(v, t, fx));
      break;
    case "tower": {
      const on = w.wave || w.current.restored,
        c = on ? cyan : 0xff583d;
      cyl(dark, 0, 4, 0, 43, 8, 43);
      cyl(steel, 0, 9, 0, 37, 3, 37);
      for (const s of [-1, 1])
        for (const k of [-1, 1]) {
          box(steel, s * 9, 38, k * 9, 4, 64, 4, 0, -k * 0.16, s * 0.16);
          box(0xf99132, s * 13, 15, k * 13, 6, 9, 6);
          for (let j = 0; j < 3; j++)
            box(
              light,
              s * (12 - 3 * j),
              20 + 17 * j,
              0,
              1.5,
              25 - j * 2,
              2,
              0,
              s * k * (0.87 - j * 0.14),
              s * 0.16,
            );
        }
      cyl(dark, 0, 47, 0, 5, 87, 5);
      for (const y of [30, 51, 70])
        cyl(steel, 0, y, 0, 40 - y * 0.35, 2, 40 - y * 0.35);
      cyl(c, 0, 78, 0, 10, 14, 10, 0, 0, 0, 1);
      cone(dark, 0, 88, 0, 21, 9, 21);
      cyl(light, 0, 98, 0, 1.5, 25, 1.5);
      rock(c, 0, 111, 0, 4, 5, 4, 0, 0, 0, 1);
      v.glow(c, 0, 111, 0, 17, 0.6 + 0.5 * sin(t * 6));
      v.glow(c, 0, 79, 4, 50, 0.72 + sin(t * 4) * 0.2);
      v.group(0, 73, 0, t * 1.8, () => {
        box(steel, 0, 0, 8, 5, 5, 13);
        cyl(light, 0, 0, 14, 18, 3, 18, 0, 1.22);
        v.glow(c, 0, 0, 20, 17);
      });
      box(dark, 0, 14, 15, 16, 17, 8);
      box(c, 0, 17, 19, 12, 6, 1, 0, 0, 0, 1);
      v.ring(c, 0, 1, 0, 53 + sin(t * 3) * 2, 0.7);
      break;
    }
    case "tree": {
      const seed = o.x * 31 + o.y,
        height = 64 + sin(seed) * 21;
      const leaves = [
        0x236054, 0x367951, 0x346673, 0x47776a, 0x6b7548, 0x396755, 0x8a814a,
        0x99bdcd, 0x316685, 0x833c60,
      ][z];
      cyl(0x644138, 0, height * 0.32, 0, 10, height * 0.64, 10);
      for (let j = 0; j < 6; j++) {
        const a = j * 1.04;
        box(0x49302e, cos(a) * 6, 4, sin(a) * 6, 15, 5, 6, -a, 0, -0.44);
      }
      for (let j = 0; j < 4; j++) {
        const radius = 48 - j * 7 + sin(seed) * 6,
          wind = sin(t * 1.5 + seed) * j * 0.7;
        cone(
          j === 0 ? 0x173f3f : leaves,
          wind,
          height * (0.5 + j * 0.146),
          0,
          radius,
          height * 0.6,
          radius,
          j + seed,
          0,
          -wind * 0.025,
        );
        if (z === 7)
          cone(
            0xe5ffff,
            wind,
            height * (0.57 + j * 0.146),
            0,
            radius * 0.93,
            height * 0.51,
            radius * 0.93,
            j + seed,
          );
        for (let k = 0; k < 4; k++) {
          const a = j + k * 1.57;
          cone(
            leaves,
            wind + cos(a) * radius * 0.29,
            height * (0.4 + j * 0.146),
            sin(a) * radius * 0.29,
            radius * 0.49,
            18,
            radius * 0.49,
            a,
            -0.22,
          );
        }
      }
      break;
    }
    case "rock":
      for (let i = 0; i < 4; i++)
        rock(
          i % 2 ? steel : light,
          i * 6 - 9,
          5,
          cos(i) * 6,
          19,
          18 + cos(i) * 7,
          16,
          i,
          0.32,
        );
      break;
    case "ruin": {
      const walls = [
        0x926154, 0x6e6243, 0x476573, 0xb3c6bf, 0x975241, 0x576552, 0x976855,
        0x7392b7, 0x589197, 0x6c4357,
      ][z];
      box(steel, 0, 4, 0, 116, 8, 64);
      box(walls, 0, 31, -29, 115, 52, 6);
      for (const s of [-1, 1]) {
        box(walls, s * 54, 32, 0, 7, 55, 61);
        box(walls, s * 33, 26, 28, 41, 46, 7);
        box(dark, s * 33, 26, 32, 24, 26, 1);
        for (const k of [-1, 1])
          box(
            k === s ? 0x255369 : 0xc99156,
            s * 33 + k * 5,
            26,
            33,
            9,
            20,
            1,
            0,
            0,
            0,
            k === s ? 0 : 0.62,
          );
        box(wood, s * 33, 25, 34, 30, 4, 2, 0, 0, s * 0.33);
        box(light, s * 33, 13, 33, 29, 3, 4);
        for (let i = 0; i < 4; i++)
          box(
            0x354957,
            s * 32,
            57 + i * 2,
            i * 12 - 22,
            58,
            5,
            11,
            0,
            0.1,
            s * 0.16,
          );
        for (let i = 0; i < 7; i++)
          rock(steel, s * (15 + i * 5), 8, 20 + cos(i) * 6, 9, 13, 12, i);
      }
      box(0x233244, 0, 30, 1, 28, 47, 4);
      box(dark, 0, 45, 30, 30, 9, 9);
      box(gold, 0, 44, 35, 16, 3, 2, 0, 0, 0, 0.9);
      v.glow(gold, 0, 42, 37, 27, 0.47);
      for (let i = 0; i < 6; i++)
        box(
          0x476147,
          39 + i * 3,
          49 + sin(i) * 6,
          33,
          3,
          16 + cos(i) * 8,
          4,
          0,
          0,
          0.15,
        );
      break;
    }
  }
}

export function resource(v: Volume, n: Node, t: number) {
  const { box, rock, cyl, cone } = v,
    id = n.id;
  v.shadow(23, 16);
  if (id === 0) {
    for (let i = 0; i < 3; i++) {
      const y = i === 1 ? 9 : 4,
        z = (i - 1) * 4;
      cyl(wood, 0, y, z, 7, 22, 7, 0, 0, 1.57);
      cyl(0xeab879, 0, y, z, 5, 22.5, 5, 0, 0, 1.57);
    }
  } else if (id === 1 || id === 7) {
    for (let i = 0; i < 5; i++) {
      if (id === 7)
        rock(
          i % 2 ? 0x928c86 : steel,
          cos(i * 5) * 6,
          4,
          sin(i * 5) * 5,
          12,
          i + 9,
          13,
          i,
        );
      else
        box(
          i % 2 ? 0xbd572a : steel,
          cos(i * 5) * 5,
          i * 2 + 2,
          sin(i * 5) * 5,
          13,
          4,
          7,
          i,
          0.34,
        );
    }
  } else if (id === 2) {
    for (let i = -1; i <= 1; i++)
      v.crystal(
        i ? 0x419eeb : cyan,
        i * 6,
        8,
        0,
        10,
        i ? 17 : 24,
        9,
        t,
        0,
        -i * 0.45,
        0.82,
      );
    v.glow(cyan, 0, 10, 0, 23);
  } else if (id === 3 || id === 6) {
    for (let i = 0; i < 8; i++) {
      const x = cos(i * 2.4) * 7,
        z = sin(i * 2.4) * 6;
      cone(
        i % 2 ? 0x79b95a : 0x438651,
        x,
        6,
        z,
        10,
        13,
        10,
        i,
        sin(t + i) * 0.3,
      );
      if (id === 3 && i % 2) rock(0xff2855, x, 12, z, 5, 5, 5, i, 0, 0, 0.69);
    }
  } else if (id === 8 || id === 9) {
    cyl(0x29698a, 0, 0.42, 0, 32, 0.6, 21);
    v.ring(0x60abbe, 0, 1, 0, (t % 2) * 9 + 6, 0.55);
    if (id === 8) rock(light, sin(t * 2) * 6, 2, cos(t) * 4, 12, 5, 4, t);
  } else if (id === 10) rock(0xce4545, 0, 5, 0, 20, 12, 12);
  else if (id === 4) {
    cyl(0x60b5dc, 0, 7, 0, 10, 14, 10);
    cyl(light, 0, 15, 0, 6, 3, 6);
  } else if (id === 5) {
    for (let i = 0; i < 3; i++)
      box(i === 1 ? 0xbb7a45 : 0xe8d6b3, 0, 2 + i * 3, 0, 17, 3, 11, i * 0.12);
  } else {
    const c = id >= 25 ? hex(rarity[tier(id)]) : gold;
    v.group(0, 9 + sin(t * 3), 0, t, () => {
      if (id < 25) box(steel, 0, 0, 0, 15, 12, 11);
      else {
        const i = slot(id);
        box(c, 0, 0, 0, i === 3 ? 15 : 11, i === 3 ? 5 : 12, 7);
        for (const s of [-1, 1]) box(dark, s * 5, 2, 3, 4, i + 4, 5);
      }
      box(c, 0, 0, 4, 3, 12, 2, 0, 0, 0, 1);
    });
    v.ring(c, 0, 1, 0, 23);
  }
}

export function pickup(v: Volume, l: Loot, t: number) {
  const c = l.kind === "med" ? 0xff4a54 : l.kind === "fuse" ? gold : cyan;
  v.shadow(20, 15);
  v.group(0, 12 + sin(t * 3 + l.x) * 2, 0, t * 1.4, () => {
    if (l.kind === "med") {
      v.box(0xf7dec3, 0, 0, 0, 16, 12, 9);
      for (const s of [0, 1])
        v.box(c, 0, 0, 0, s ? 3 : 10, s ? 10 : 3, 10, 0, 0, 0, 1);
    } else {
      v.cyl(c, 0, 0, 0, 8, 14, 8, 0, 0, 0.38, 1);
      for (const s of [-1, 1])
        v.cyl(steel, -s * 2.6, s * 6.6, 0, 10, 4, 10, 0, 0, 0.38);
    }
  });
  v.glow(c, 0, 11, 0, 23, 0.53);
  v.ring(c, 0, 0.8, 0, 22 + sin(t * 3));
  if (l.kind === "fuse")
    v.crystal(gold, 0, 31 + sin(t * 3) * 2, 0, 8, 12, 8, t, 0, 0, 1);
}
