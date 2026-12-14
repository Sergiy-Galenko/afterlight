import type { Campaign, Structure } from "@afterlight/core";
import type { Motion } from "./motion";
import {
  type Volume,
  sin,
  cos,
  turn,
  unit,
  cyan,
  light,
  dark,
  wood,
  gold,
  steel,
} from "./volume";

export function fire(v: Volume, t: number, fx: boolean) {
  for (let i = 0; i < 9; i++) {
    const a = (turn * i) / 9,
      h = 12 + sin(12 * t + i * 22) * 5 + cos(t * 6 + i) * 4;
    v.cone(
      0xff5518,
      5 * cos(a),
      h / 2,
      5 * sin(a),
      7,
      h,
      7,
      a,
      0.14,
      sin(t * 5 + i) * 0.23,
      1,
    );
    v.crystal(
      0xffdd49,
      3 * cos(a),
      h * 0.49,
      3 * sin(a),
      5,
      h * 1.1,
      6,
      0,
      0,
      0.15,
      1,
    );
    if (fx) {
      const u = (i / 9 + t * 0.58) % 1;
      v.box(
        gold,
        cos(i * 7 + t) * 7 + u * 6,
        13 + u * 28,
        sin(i * 9) * 7,
        1.3,
        1.7,
        1.3,
        t,
        0,
        0,
        1,
      );
      if (i % 3 === 0)
        v.rock(
          0x505563,
          u * 9 + sin(t * 3 + i) * 4,
          21 + u * 29,
          0,
          7 * (1 - u),
          7 * (1 - u),
          7 * (1 - u),
          t,
        );
    }
  }
  v.glow(0xff6b13, 0, 14, 3, 48 + sin(t * 9) * 3, 0.85);
  v.glow(gold, 0, 10, 5, 22, 0.85);
}

export function structure(
  v: Volume,
  w: Campaign,
  m: Motion,
  b: Structure,
  fx: boolean,
  preview = false,
) {
  const { box, cyl, rock } = v,
    t = w.time,
    id = b.id,
    open = m.opening(b, id === 4 ? w.structure === b : b.open, t),
    progress = unit(1 - (b.due - t) / 35),
    active = id === 6 ? w.current.powerUntil > t : w.powered,
    glow = active ? cyan : 0xfd5441;
  v.shadow(30, 24);
  if (preview) {
    const c = w.canBuild ? 0x47ffba : 0xff513e;
    for (const s of [-1, 1]) {
      box(c, s * 15, 1, 0, 1.6, 1, 31, 0, 0, 0, 1);
      box(c, 0, 1, s * 15, 31, 1, 1.6, 0, 0, 0, 1);
    }
    v.glow(c, 0, 8, 0, 34, 0.46);
  }
  v.group(
    0,
    0,
    0,
    0,
    () => {
      if (id === 0) {
        for (let i = 0; i < 10; i++)
          rock(steel, cos(i * 0.628) * 11, 2, sin(i * 0.628) * 11, 8, 6, 8, i);
        for (let i = 0; i < 3; i++) box(wood, 0, 4, 0, 19, 4, 4, i * 2);
        v.group(0, 5, 0, 0, () => fire(v, t, fx));
      } else if ([1, 2, 19, 20, 21].includes(id)) {
        const fence = id >= 20,
          door = id === 2 || id === 21,
          h = fence ? 20 : 32;
        for (const s of [-1, 1]) {
          box(dark, s * 14, h / 2, 0, 4, h, 6);
          box(steel, s * 14, h, 0, 5, 2, 7);
        }
        v.group(-13, 0, 0, open * 1.45, () => {
          for (let i = 0; i < 7; i++) {
            if (id === 19 && i > 0 && i < 6) continue;
            box(
              i % 2 ? wood : 0xbd784c,
              2 + i * 3.7,
              h / 2,
              0,
              fence ? 2.6 : 3.55,
              h - 1,
              4,
            );
          }
          for (const y of [5, h - 5])
            box(door ? steel : 0x5a3730, 13, y, 0, 26, 3, 6);
          if (door) box(gold, 23, 13, 3, 3, 3, 2);
          if (id === 19) box(light, 13, 16, 0, 2, 23, 2);
        });
      } else if (id === 3) {
        box(wood, 0, 4, 0, 19, 7, 30);
        box(0xa5b5b9, 0, 8, 0, 18, 3, 29);
        box(0xc44838, 0, 10, 5, 19, 3, 20);
        box(0xffead5, 0, 11, -10, 14, 4, 7);
      } else if (id === 4) {
        box(wood, 0, 6, 0, 25, 12, 17);
        box(dark, 0, 12, 0, 22, 1, 14);
        v.group(
          0,
          12,
          -8,
          0,
          () => {
            box(0xc18040, 0, 2, 8, 26, 5, 18);
            for (const s of [-1, 1]) box(steel, s * 9, 2, 8, 3, 6, 19);
            box(gold, 0, 0, 17, 4, 5, 2);
          },
          1,
          -open * 1.26,
        );
      } else if (id === 5) {
        box(wood, 0, 3, 0, 29, 6, 28);
        for (const s of [-1, 1])
          for (const z of [-12, 12]) {
            box(light, s * 13, 12, z, 2, 24, 2);
            box(cyan, s * 7, 26, z, 18, 2, 2, 0, 0, -s * 0.54);
          }
        box(light, 0, 30, 0, 2, 2, 28);
        for (let i = -1; i <= 1; i++)
          for (const z of [-6, 6]) {
            const h = progress * 9 + 3;
            v.cone(0x66b747, i * 8, 5 + h / 2, z, 8, h, 9, 0, sin(t + i) * 0.1);
            if (progress === 1) rock(0xff5632, i * 8, 6 + h, z, 4, 4, 4);
          }
      } else if (id === 6) {
        box(dark, 0, 3, 0, 28, 6, 21);
        box(0xe38631, 0, 11, 0, 25, 14, 18);
        cyl(steel, 0, 19, 0, 8, 24, 8, 0, 0, 1.57);
        cyl(dark, 4, 11, 10, 12, 2, 12, 0, 1.57);
        for (let j = 0; j < 3; j++)
          box(
            steel,
            4,
            11,
            11,
            2,
            10,
            1,
            0,
            0,
            j * 1.04 + (active ? t * 6 : 0),
          );
        box(glow, -7, 13, 10, 4, 3, 2, 0, 0, 0, 1);
      } else if (id === 7) {
        cyl(dark, 0, 3, 0, 11, 6, 11);
        cyl(steel, 0, 24, 0, 3, 44, 3);
        cyl(active ? gold : steel, 0, 44, 0, 9, 11, 9, 0, 0, 0, 0.87);
        v.cone(dark, 0, 52, 0, 18, 8, 18);
        if (active) v.glow(gold, 0, 44, 2, 31, 0.85);
      } else if (id === 8) {
        cyl(steel, 0, 9, 0, 20, 18, 20);
        cyl(0x449fc8, 0, 18, 0, 18, 1, 18);
        for (const s of [-1, 1])
          box(light, s * 7, 22, 0, 16, 2, 24, 0, 0, s * 0.48);
        if (progress === 1) v.glow(cyan, 0, 22, 0, 17);
      } else if (id === 10) {
        box(steel, 0, 12, 0, 23, 24, 21);
        cyl(dark, 4, 30, -4, 10, 14, 10);
        box(0xff7813, 0, 10, 11, 15, 10, 2, 0, 0, 0, 1);
        for (let i = -2; i <= 2; i++) box(dark, i * 3, 10, 12, 1, 12, 1);
        v.glow(0xff6112, 0, 11, 14, 22, 0.51 + sin(t * 7) * 0.1);
      } else if (id === 18 || id === 22) {
        for (let i = 0; i < 6; i++)
          box(
            id === 18 ? steel : wood,
            i * 5.3 - 13.25,
            1,
            0,
            5.1,
            id === 18 ? 4 : 2,
            31,
          );
      } else if (id === 23) {
        for (const s of [-1, 1]) {
          for (const z of [-12, 12]) box(wood, s * 12, 13, z, 2, 26, 2);
          box(0xb54837, s * 8, 30, 0, 19, 3, 32, 0, 0, -s * 0.48);
        }
      } else if (id === 26) {
        cyl(dark, 0, 8, 0, 5, 16, 5);
        v.group(
          0,
          16,
          0,
          0,
          () => {
            box(light, 0, 0, 0, 29, 2, 24);
            for (let i = -1; i <= 1; i++)
              for (const s of [-1, 1])
                box(0x2057ae, i * 9, 1, s * 5.6, 8.5, 1, 10.7);
          },
          1,
          0.56,
        );
      } else {
        const width = id === 25 ? 14 : 26;
        for (const s of [-1, 1])
          for (const z of [-7, 7])
            box(dark, s * (width / 2 - 2), 7, z, 3, 14, 3);
        box(id === 13 ? light : wood, 0, 14, 0, width, 3, 19);
        if (id === 25) box(wood, 0, 21, -8, 14, 16, 3);
        if (id === 9) {
          cyl(steel, -6, 20, 0, 11, 3, 11, 0, 1.57);
          box(gold, 6, 17, 3, 11, 2, 3, 0.4);
        }
        if (id === 11) {
          cyl(dark, 0, 18, 0, 14, 6, 14);
          cyl(0xf48f32, 0, 21, 0, 12, 1, 12);
        }
        if (id === 12)
          for (let i = -1; i <= 1; i++)
            cyl(
              [cyan, gold, 0xdc78ff][i + 1],
              i * 7,
              20,
              0,
              4,
              11 + i * 2,
              4,
              0,
              0,
              0,
              0.6,
            );
        if (id === 13) {
          box(0xe8eeec, 0, 22, 0, 18, 14, 8);
          for (const s of [0, 1])
            box(0xfa3535, 0, 22, 4.2, s ? 10 : 3, s ? 3 : 10, 1, 0, 0, 0, 0.8);
        }
        if (id === 14 || id === 16) {
          box(dark, 0, 23, -4, 20, 15, 6);
          box(glow, 0, 23, -0.8, 16, 10, 1, 0, 0, 0, 0.73);
          for (let i = 0; i < 4; i++) box(dark, i * 4 - 6, 23, 0, 1, 9, 1);
          if (id === 16) cyl(gold, 0, 17, 4, 10, 2, 10);
        }
        if (id === 15)
          for (const s of [-1, 1])
            box(steel, s * 6, 19, 0, 10, 9, 16, 0, 0, s * t);
        if (id === 17) {
          box(0xe6cd93, 0, 16, 0, 16, 1, 11);
          v.crystal(cyan, 0, 23 + sin(t * 2), 0, 7, 10, 7, t, 0, 0, 0.8);
        }
      }
      if (b.level > 1) v.ring(gold, 0, 1, 0, 31);
    },
    preview ? 1 : Math.max(0.03, m.construction(b, t)),
  );
}
