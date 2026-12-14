import {
  type Campaign,
  type Enemy,
  type Point,
  angle,
  tier,
  rarity,
} from "@afterlight/core";
import {
  type Volume,
  hex,
  cos,
  sin,
  turn,
  cyan,
  gold,
  dark,
  light,
  steel,
  unit,
} from "./volume";
import type { Motion } from "./motion";

const half = Math.PI / 2;
export function vehicle(
  v: Volume,
  id: number,
  paint: number,
  t: number,
  parked = false,
) {
  const { box, cyl } = v,
    bike = id < 2,
    boat = id === 4,
    truck = id === 3,
    cart = id === 5;
  const width = bike ? 8 : boat ? 25 : truck ? 36 : 32,
    len = bike ? 35 : truck ? 78 : boat ? 60 : 63;
  v.shadow(width + 7, len);
  if (boat) {
    for (let i = -2; i <= 2; i++)
      box(
        i === 0 ? 0xb68354 : paint,
        i * 5,
        6 + Math.abs(i) * 2,
        0,
        5,
        6,
        len - Math.abs(i) * 8,
      );
    for (const s of [-1, 1]) {
      box(0x734535, s * 12, 13, 0, 3, 7, 43);
      for (let i = 0; i < 5; i++)
        box(
          0x86e0ea,
          s * (14 + i),
          1,
          -6 - i * 6 + sin(t * 3 + i) * 2,
          1,
          1,
          4,
        );
    }
    return;
  }
  for (const x of bike ? [0] : [-width / 2, width / 2]) {
    for (const z of [-len * 0.32, len * 0.32]) {
      cyl(0x141926, x, 7, z, 14, 5, 14, 0, 0, half);
      cyl(steel, x, 7, z, 8, 5.6, 8, 0, 0, half);
      box(light, x, 7, z, 6, 1, 7, 0, t);
    }
  }
  box(dark, 0, 9, 0, width, 6, len);
  box(paint, 0, 13, 0, width + 1, 7, len);
  if (bike) {
    box(0x2a2330, 0, 18, -6, 8, 3, 15);
    box(steel, 0, 20, 10, 20, 2, 2);
  } else if (cart || truck) {
    for (const s of [-1, 1])
      box(
        steel,
        s * (width / 2 - 1),
        19,
        truck ? -12 : 0,
        3,
        12,
        truck ? 50 : len,
      );
    box(paint, 0, 18, truck ? 26 : -len / 2, width, 10, 10);
  } else {
    box(0x203344, 0, 21, -4, width - 3, 12, 36);
    box(paint, 0, 28, -5, width - 2, 3, 33);
    for (const z of [-21, -6, 13]) box(paint, 0, 21, z, width - 1, 11, 2);
    box(0x608c99, 0, 22, 14, width - 6, 8, 1, 0, -0.23);
    box(steel, 0, 9, len / 2, width + 2, 4, 3);
    if (id === 6) box(cyan, 0, 16, len / 2, width, 1, 2, 0, 0, 0, 1);
    if (parked)
      for (let i = 0; i < 8; i++)
        box(
          0x733826,
          cos(i * 7) * 8,
          29.6,
          sin(i * 4) * 11 - 5,
          3 + (i % 4),
          0.4,
          3,
          i,
        );
  }
  for (const s of [-1, 1]) {
    const x = s * width * 0.34;
    box(gold, x, 13, len / 2, width * 0.2, 4, 2, 0, 0, 0, 0.95);
    box(0xff382c, x, 13, -len / 2, width * 0.16, 3, 2, 0, 0, 0, 0.9);
    v.glow(
      gold,
      x,
      14,
      len / 2 + 2,
      16,
      parked ? 0.4 + 0.2 * sin(t * 4) : 0.75,
    );
  }
}

export function person(
  v: Volume,
  w: Campaign,
  m: Motion,
  p: Point,
  role: "hero" | "trader" | "settler" | "lost" | "echo",
  cellar = false,
) {
  const { box, cyl, rock } = v,
    t = w.time,
    hero = role === "hero",
    rider = hero && w.riding && !cellar;
  const pose = m.pose(p, t),
    stride = hero && !rider && pose.speed > 1 ? sin(pose.stride) : 0;
  const gear = (i: number, base: number) =>
    hero && w.gear[i] >= 25 ? hex(rarity[tier(w.gear[i])]) : base;
  const coat =
    role === "trader"
      ? 0x278a83
      : role === "lost"
        ? 0xe28e36
        : role === "settler"
          ? 0x69a9b0
          : role === "echo"
            ? 0x85c4ea
            : gear(0, 0x3f607a);
  const scarf = hero ? 0xff6731 : role === "echo" ? cyan : gold,
    hit = hero && w.hurt > 0 && w.hurt < 0.6 && sin(t * 32) > 0;
  const yaw = hero
    ? half - w.facing
    : role === "echo"
      ? half - pose.heading
      : half - angle(p, w.hero);
  const fall = hero ? m.fall : 0,
    swing = hero ? unit(w.swing / 0.38) : 0,
    block = hero && w.guard;
  v.group(
    p.x,
    0,
    p.y,
    yaw,
    () => {
      v.shadow(25, 19);
      if (rider) vehicle(v, w.vehicle, hex(w.paint), pose.stride);
      const rideHeight = rider
        ? ([11, 12, 24, 12, 7, 9, 24][w.vehicle] ?? 0)
        : 0;
      v.group(
        0,
        rideHeight + Math.abs(stride) * 1.7 + fall * 6,
        0,
        0,
        () => {
          for (const s of [-1, 1]) {
            v.group(
              s * 3.6,
              12,
              0,
              0,
              () => {
                box(0x293345, 0, -4, 0, 5, 8, 6);
                box(gear(2, 0x342733), 0, -9, 1, 5.8, 5, 8);
              },
              1,
              rider ? -1 : s * stride * 0.68,
            );
          }
          v.group(
            0,
            12 + sin(t * 3) * 0.55,
            0,
            0,
            () => {
              box(hit ? 0xffc9bf : coat, 0, 6, 0, 13, 15, 10);
              box(dark, 0, 1, 0, 14, 3, 11);
              box(0xcf9452, 0, 1, 6, 4, 2.5, 1);
              box(gear(1, 0x724136), 0, 7, -7, 13, 14, 6);
              box(0xad7643, 0, 10, -10, 12, 4, 2);
              cyl(steel, 0, 15, -8, 5, 16, 5, 0, 0, half);
              for (const s of [-1, 1]) {
                box(0x352937, s * 4.5, 7, 5, 2.3, 10, 1.8);
                const active = hero && s === -1;
                v.group(
                  s * 8,
                  11,
                  0,
                  active && swing ? (swing - 0.5) * 3.2 : 0,
                  () => {
                    box(coat, 0, -3, 0, 5.4, 8, 6);
                    box(gear(4, 0x513947), 0, -9, 0, 5, 5, 5);
                    if (active) {
                      box(0x98d9ea, 0, -11, 10, 1.9, 2.3, 18, 0, 0.08, 0, 0.38);
                      box(steel, 0, -10, 2, 2, 7, 2);
                    } else if (hero && w.light) {
                      cyl(dark, 0, -10, 3, 4, 7, 4, 0, half);
                      cyl(0xffedaf, 0, -10, 7, 4, 1, 4, 0, half, 0, 1);
                      v.glow(gold, 0, -10, 9, 13, 0.9);
                    }
                  },
                  1,
                  block
                    ? -1.45
                    : rider
                      ? -0.95
                      : active && swing
                        ? -1.35
                        : hero && s === 1 && w.light
                          ? -0.94
                          : stride * s * 0.6,
                );
              }
              box(gear(5, scarf), 0, 14, 0, 16, 4, 13, 0, 0, 0.07);
              box(
                scarf,
                -7,
                11,
                -9,
                4,
                12,
                3,
                0,
                sin(t * 5) * 0.23 + 0.38,
                0.13,
              );
              const hair = hero
                ? hex(w.hair)
                : role === "trader"
                  ? 0x204754
                  : 0x59352b;
              box(0xd7966a, 0, 21, 1, 11, 11, 10);
              box(dark, 0, 19, 6, 12, 4, 2);
              if (!hero || !w.style) {
                rock(hero ? 0x395b76 : hair, 0, 23, -2, 20, 19, 17, 0.4);
                box(hero ? 0x567892 : hair, 0, 27, 1, 15, 4, 13);
                box(dark, 0, 24, 6, 13, 2, 2);
                for (const s of [-1, 1]) box(coat, s * 6.4, 21, 1, 2.6, 10, 10);
              } else {
                box(hair, 0, 27, 0, 14, 5, 13);
                if (w.style === 1) box(hair, 0, 22, -4, 15, 12, 8);
                else
                  for (let i = -2; i <= 2; i++)
                    v.cone(hair, i * 2.7, 30, 0, 5, 7, 8, 0, -0.28);
              }
              for (const s of [-1, 1])
                box(
                  gear(3, hero ? cyan : gold),
                  s * 2.65,
                  22,
                  6.45,
                  3.8,
                  1.8,
                  1,
                  0,
                  0,
                  0,
                  1,
                );
            },
            1,
            hero && w.dash > 0 ? 0.72 : 0.055,
          );
        },
        1,
        fall * 1.53,
      );
      if (swing > 0)
        for (let j = 0; j < 12; j++) {
          const a = (swing - 0.5) * 2.65 + j * 0.08;
          box(
            0xffe1a3,
            sin(a) * 37,
            15 + j * 0.34,
            cos(a) * 37,
            3.4,
            0.7,
            3 - j * 0.19,
            a,
            0,
            0,
            0.9,
          );
        }
    },
    hero ? 1 : 0.9,
  );
}

const hides = [
  0x383051, 0x632434, 0x663689, 0x7a493c, 0x275689, 0x88502b, 0x488d8b,
  0x74375e, 0x72644a, 0x423761, 0x516390, 0x5a4374, 0x722f68, 0x69747c,
  0x371a46,
];
export function monster(v: Volume, w: Campaign, m: Motion, e: Enemy) {
  const { box, rock, cone, crystal } = v,
    id = e.species,
    boss = id >= 10,
    spider = [3, 7, 12].includes(id),
    floating = [0, 2, 4, 6, 10, 14].includes(id);
  const pose = m.pose(e, w.time),
    t = w.time + e.home.x,
    step = pose.speed ? sin(pose.stride) : 0;
  const skin = e.hit > 0.07 ? 0xf69885 : hides[id],
    eye = e.phase ? 0xffbd39 : e.hunter || boss ? 0xff4033 : 0xdb86ff;
  const attack = e.state === "attack" ? unit((e.cd - 0.76) * 3) : 0;
  v.group(
    e.x,
    0,
    e.y,
    half - (e.state === "idle" ? pose.heading : angle(e, w.hero)),
    () => {
      v.shadow(28, 20);
      const y =
        (floating ? 20 + sin(t * 3) * 3 : spider ? 11 : 17) +
        Math.abs(step) * 2;
      v.group(
        0,
        y,
        attack * 5,
        0,
        () => {
          if (id === 10 || id === 14) {
            rock(skin, 0, 0, 0, 27, 26, 25, t * 0.4);
            rock(id === 10 ? 0xe9b68d : 0x120e2a, 0, 1, 9, 22, 17, 14);
            rock(eye, cos(t * 2) * 4, 1 + sin(t) * 2, 16, 7, 12, 3, 0, 0, 0, 1);
            for (let j = 0; j < 14; j++) {
              const a = t * 0.8 + (j * turn) / 14;
              crystal(
                id === 14 ? 0xff641a : 0x8abebb,
                sin(a) * 19,
                cos(a) * 19,
                sin(a * 2) * 4,
                4,
                8 + sin(4 * t + j) * 3,
                5,
                0,
                0,
                -a,
                0.75,
              );
            }
            v.glow(eye, 0, 1, 18, 25, 0.7);
            return;
          }
          if (id === 13) box(skin, 0, 0, 0, 23, 19, 17);
          else
            rock(
              skin,
              0,
              0,
              0,
              spider ? 23 : 17,
              spider ? 15 : 24,
              spider ? 29 : 15,
              t * 0.06,
            );
          if (floating)
            for (let i = -2; i <= 2; i++)
              crystal(
                skin,
                i * 3,
                -9 + sin(i + t * 3) * 3,
                -4,
                6,
                17,
                6,
                0,
                0.37,
              );
          for (const s of [-1, 1]) {
            if (spider) {
              for (let j = -1; j <= 1; j++) {
                const k = sin(pose.stride + s * 2 + j * 3);
                box(
                  skin,
                  s * 12,
                  0,
                  j * 9,
                  15,
                  3,
                  4,
                  -s * j * 0.5,
                  0,
                  s * 0.28,
                );
                cone(
                  dark,
                  s * 20,
                  -4 + k * 2,
                  j * 12,
                  5,
                  19,
                  5,
                  0,
                  j * 0.18,
                  s * 0.48,
                );
              }
            } else {
              if (!floating)
                box(
                  dark,
                  s * 5,
                  -10,
                  step * s * 4,
                  6,
                  14,
                  7,
                  0,
                  -s * step * 0.55,
                );
              box(
                skin,
                s * 10,
                0,
                3 + attack * 6,
                5,
                18,
                6,
                0,
                -0.35 + s * step * 0.4 - attack,
                s * 0.26,
              );
              crystal(
                eye,
                s * 11,
                -7,
                8 + attack * 5,
                3,
                7,
                3,
                0,
                -0.65,
                0,
                0.72,
              );
            }
          }
          const h = spider ? 3 : 9;
          rock(dark, 0, h, 7, 16, 14, 14);
          for (const s of [-1, 1]) {
            box(eye, s * 3, h + 1, 13, 4.2, 1.8, 2, 0, 0, s * 0.2, 1);
            if (e.hunter || id === 8)
              cone(
                id === 11 ? gold : skin,
                s * 6,
                h + 8,
                4,
                6,
                13,
                6,
                0,
                -0.22,
                -s * 0.4,
              );
          }
          if (id === 11)
            for (let i = -2; i <= 2; i++) cone(gold, i * 3, 19, 8, 4, 9, 4);
          if (id === 9 || id === 4)
            for (let i = -2; i <= 2; i++)
              cone(light, i * 2, h - 3, 13, 2, 6, 2, 0, Math.PI);
          v.glow(eye, 0, h, 15, 14, 0.75);
        },
        1,
        attack * 0.4,
      );
    },
    boss ? (e.phase ? 2.12 : 1.9) : id === 7 ? 1.32 : id === 3 ? 0.76 : 1,
  );
}

export function companion(v: Volume, w: Campaign, m: Motion) {
  const { box, rock } = v,
    id = w.pet,
    t = w.time,
    p = w.hero,
    pose = m.pose(p, t),
    bird = id === 2,
    bot = id === 3 || id === 4;
  const a = pose.speed ? pose.heading : w.facing,
    dist = w.riding ? 49 : 29;
  v.group(
    p.x - cos(a) * dist,
    0,
    p.y - sin(a) * dist,
    half - a,
    () => {
      v.shadow(19, 18);
      const c = [0xc77a3e, 0xe0c7a8, 0x292843, 0xa9adb5, 0x447ca4, 0x8769bf][
        id
      ];
      v.group(
        0,
        bird || id === 4
          ? 33 + sin(t * 4) * 3
          : 10 + Math.abs(sin(pose.stride)) * 1.5,
        0,
        0,
        () => {
          box(c, 0, 0, 0, 10, 9, 16);
          rock(c, 0, 5, 7, 13, 13, 12);
          for (const s of [-1, 1]) {
            box(cyan, s * 2.5, 6, 12, 2, 2, 2, 0, 0, 0, 1);
            if (bird)
              box(c, s * 10, 2, 0, 17, 1, 8, 0, 0, s * sin(t * 12) * 0.7);
            else if (id === 4) box(steel, s * 10, 4, 0, 17, 1, 2, t * 32);
            else {
              for (const z of [-5, 5])
                box(
                  bot ? dark : c,
                  s * 4,
                  -5,
                  z,
                  3,
                  10,
                  4,
                  0,
                  s * Math.sign(z) * sin(pose.stride) * 0.68,
                );
              if (!bot) v.cone(c, s * 4, 11, 6, 5, 8, 5, 0, -0.3);
            }
          }
          if (!bot) box(c, 0, 3, -11, 3, 4, 10, sin(t * 7) * 0.57, 0.55);
          if (id === 4) v.glow(cyan, 0, 0, 8, 16);
        },
      );
    },
    id === 1 ? 0.68 : id === 5 ? 1.27 : 1,
  );
}
