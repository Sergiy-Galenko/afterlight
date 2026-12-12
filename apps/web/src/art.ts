import {
  beacon,
  width,
  height,
  obstacles,
  Campaign as World,
  colors,
  trader,
  archive,
  Point,
  Enemy,
  Structure,
  angle,
  distance,
  offset,
} from "@afterlight/core";
import {
  brush,
  rect,
  glow,
  type Canvas as C,
  phase,
  cycle,
  frame,
  ice,
  gold,
} from "./pixels";
import { hero, foe, companion, npc } from "./actors";
import { structure } from "./structures";
import { resource, pickup, terminal } from "./objects";
import type { Motion } from "./motion";
export function ground(zone = 0) {
  const el = document.createElement("canvas");
  el.width = width;
  el.height = height;
  const c = el.getContext("2d")!;
  let seed = 17 + zone * 101;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  rect(c, colors[zone], 0, 0, width, height);
  for (let i = 0; i < 6000; i++) {
    const x = random() * width,
      y = random() * height;
    rect(
      c,
      random() < 0.5 ? "#17343866" : "#32605445",
      x,
      y,
      10 + Math.floor(random() * 58),
      6 + Math.floor(random() * 21),
    );
  }
  for (let y = 0; y < height; y += 28)
    for (let x = 0; x < width; x += 32) {
      if (Math.abs(x - 784) < 56 || Math.abs(y - 616) < 48) {
        rect(c, random() < 0.5 ? "#384850" : "#34454e", x, y, 31, 27);
        if ((x === 800 && y % 56 === 0) || (y === 616 && x % 64 === 0))
          rect(c, "#938263", x, y, 10, 3);
      }
    }
  for (let i = 0; i < 37000; i++) {
    const x = random() * width,
      y = random() * height;
    rect(
      c,
      random() < 0.5 ? "#011a2580" : "#94b69544",
      x,
      y,
      2 + Math.floor(random() * 6),
      2,
    );
    if (i % 6 === 0 && Math.abs(x - 800) > 70 && Math.abs(y - 630) > 65) {
      for (let j = 0; j < 5; j++)
        rect(
          c,
          j % 2 ? "#467360" : "#142e33",
          x + j * 2,
          y,
          2,
          -Math.ceil(random() * 8),
        );
    }
  }
  for (let i = 0; i < 260; i++) {
    const x = random() * width,
      y = random() * height;
    for (let j = 0; j < 7; j++)
      rect(
        c,
        j % 2 ? "#908261" : "#675341",
        x + random() * 22,
        y + random() * 15,
        3,
        2,
      );
  }
  if (zone === 2) {
    for (let i = 0; i < height; i += 14) rect(c, "#201c23", 730, i, 140, 8);
    for (const x of [741, 851]) rect(c, "#9a9e94", x, 0, 7, height);
  }
  if (zone === 8 || zone === 3) {
    for (let y = 0; y < height; y += 42)
      for (let x = 0; x < width; x += 42) {
        rect(c, zone === 8 ? "#3475a43a" : "#b3dbdb39", x, y, 40, 40);
        if ((x + y) % 252 === 0) rect(c, "#9fffea59", x + 6, y + 4, 10, 2);
      }
  }
  for (let j = 0; j < 64; j++) {
    const x = random() * width,
      y = random() * height;
    if (zone === 1) {
      for (let i = 0; i < 48; i++)
        rect(
          c,
          i % 3 ? "#162b21" : "#574839",
          x + Math.round(i * 0.7),
          y + i,
          5,
          3,
        );
    } else if (zone === 4 || zone === 5) {
      for (let i = 0; i < 8; i++)
        rect(c, i % 2 ? "#d6a44d" : "#1d2327", x + i * 4, y, 4, 5);
    } else if (zone === 6 || zone === 9) {
      const color = zone === 6 ? "#adff76" : "#ff51ae";
      glow(c, { x, y }, 48, color + "49");
      for (let i = 0; i < 10; i++)
        rect(c, color + "bb", x + i * 2, y + Math.sin(i) * 4, 2, 4);
    } else if (zone === 7)
      for (let i = 0; i < 24; i++)
        rect(c, "#efffff48", x + random() * 36, y + random() * 19, 9, 4);
  }
  for (const o of obstacles) {
    for (let i = 0; i < 45; i++)
      rect(
        c,
        "#08162312",
        o.x - o.w + i * 0.6,
        o.y - o.h + i * 0.22,
        o.w * 2,
        o.h * 2,
      );
  }
  return el;
}
function prop(c: C, o: (typeof obstacles)[number], w: World, fx: boolean) {
  const { line, shine, smoke, flame, box } = brush(c);
  const t = frame(w.time + phase(o)),
    wind = Math.sin(t * 1.8) + 0.55 * Math.sin(t * 3.8);
  const { x, y } = o;
  if (o.kind === "car") {
    const paint = (color: string, a: number, b: number, d: number, h: number) =>
      rect(c, color, x + a, y + b, d, h);
    paint("#0a1520", -41, -23, 83, 38);
    paint("#5c3730", -39, -24, 78, 30);
    paint("#93533a", -38, -26, 76, 21);
    paint("#313541", -22, -35, 45, 22);
    paint("#0f2230", -25, -21, 56, 15);
    paint("#6b8080", -21, -32, 48, 14);
    paint("#234651", 15, -29, 10, 20);
    paint("#bd714a", -20, -37, 35, 21);
    paint("#8b4834", -20, -34, 34, 15);
    paint("#814634", -3, -17, 3, 14);
    for (const a of [-32, 18]) {
      paint("#101721", a, 3, 14, 14);
      paint("#3a4147", a + 3, 6, 8, 8);
    }
    paint("#ffc26a", 36, -11, 4, 6);
    paint("#df4930", -40, -9, 6, 6);
    paint("#495058", -39, 1, 76, 2);
    if (fx) smoke(x + 23, y - 25, t);
    const blink = cycle(t * 0.72) < 0.13;
    if (blink) {
      paint("#ff835e", -40, -9, 6, 6);
      glow(c, { x: x - 37, y: y - 7 }, 20, "#ef463e88");
    }
    glow(c, { x: x + 38, y: y - 8 }, blink ? 17 : 32, "#ff943b88");
    shine(x + 19, y - 24, t);
    line("#505b62", x - 19, y - 34, x - 20 + wind, y - 53, 1);
  }
  if (o.kind === "fire") {
    rect(c, "#151d29", x - 10, y - 18, 21, 26);
    for (let j = 0; j < 3; j++)
      rect(c, "#704439", x - 11, y - j * 10 + 4, 23, 3);
    if (fx) smoke(x, y - 33, t, 7);
    flame(x, y - 16, t, 10);
  }
  if (o.kind === "tree" && [2, 4, 5, 8].includes(w.zone)) {
    rect(c, "#141f27", x - 17, y - 41, 34, 52);
    rect(c, w.zone === 8 ? "#497385" : "#705c4b", x - 14, y - 44, 28, 46);
    for (let i = 0; i < 4; i++)
      rect(c, "#24323e", x - 12, y - 38 + i * 9, 25, 4);
    rect(c, w.zone === 8 ? "#4afae8" : "#ff9c50", x - 9, y - 36, 4, 5);
    for (let j = 0; j < 4; j++)
      box(
        "#92faff",
        x - 5 + cycle(t * 1.5 + j * 0.24) * 12,
        y - 36 + j * 9,
        3,
        1,
      );
    if (fx) smoke(x + 4, y - 40, t, 3);
    return;
  }
  if (o.kind === "tree") {
    rect(c, "#171e27", x - 6, y - 54, 13, 59);
    rect(c, "#554439", x - 5, y - 35, 4, 38);
    for (let j = 0; j < 4; j++) {
      for (let k = 0; k < 10; k++) {
        const b = 8 - j * 2 + k * 2 + Math.sin(k * 3 + j + x) * 1.5;
        const dx = Math.round(wind * (1 + j * 0.95 - k * 0.07)),
          dy = Math.round(Math.sin(t * 2 + j + k * 0.3) * 0.75);
        rect(
          c,
          w.zone === 7 && k < 5
            ? "#bacdda"
            : w.zone === 9 && k < 4
              ? "#873862"
              : k < 3
                ? "#29564e"
                : k < 7
                  ? "#123c3b"
                  : "#0c262e",
          x - b + dx,
          y - 47 - j * 15 + k * 3 + dy,
          b * 2,
          4,
        );
        const top = y - 47 - j * 15 + k * 3 + dy;
        box(
          w.zone === 7 ? "#e4f7fa" : "#38695f",
          x - b + dx,
          top,
          4 + (k % 3),
          3,
        );
        box("#0c303798", x + b - 6 + dx, top, 6, 3);
        if (k === 8)
          for (let i = -2; i <= 2; i++) {
            const a = x + dx + i * b * 0.39;
            box("#0b282e", a, top + 2, 4, 5 + Math.sin(t * 3 + i) * 2);
          }
        if (k === 4 && fx) {
          const a = cycle(t * 0.24 + j * 0.32);
          box(
            w.zone === 7 ? "#dbefff" : "#63824e",
            x + Math.sin(t * 2 + j) * 11 + a * 27,
            top + a * 45,
            3,
            2,
          );
        }
      }
    }
  }
  if (o.kind === "rock") {
    rect(c, "#1c2833", x - 17, y - 13, 36, 22);
    rect(c, "#526371", x - 12, y - 18, 25, 15);
    rect(c, "#788585", x - 12, y - 18, 15, 4);
    line("#2e3a45", x + 2, y - 14, x - 4, y - 5);
    line("#313e49", x - 4, y - 5, x, y + 3);
    box("#699156", x - 14, y - 12, 7, 3);
    line("#789861", x - 11, y - 12, x - 9 + wind, y - 17);
    shine(x + 3, y - 14, t);
    if (fx) box("#96cbdf", x + 12, y - 7 + cycle(t * 0.75) * 13, 1, 2);
  }
  if (o.kind === "ruin") {
    rect(c, "#17222b", x - 58, y - 67, 116, 99);
    for (let j = -56; j < 55; j += 14)
      rect(c, "#39454a", x + j, y - 65, 12, 60);
    rect(c, "#52646a", x - 61, y - 69, 122, 5);
    rect(c, "#62706e", x - 61, y - 8, 122, 6);
    for (let j = -45; j <= 45; j += 36) {
      rect(c, "#071322", x + j, y + 4, 18, 20);
      rect(c, "#365561", x + j + 2, y + 6, 6, 10);
    }
    rect(c, "#1f302e", x - 21, y - 62, 42, 23);
    rect(c, "#596160", x - 19, y - 60, 38, 3);
  }
  if (o.kind === "ruin") {
    const explored = w.current.explored.includes(obstacles.indexOf(o));
    for (const a of [-41, 31]) {
      box(explored ? "#294858" : "#ab6a38", x + a, y + 7, 11, 12);
      box("#1b2933", x + a + 4, y + 7, 2, 13);
      box("#1b2933", x + a, y + 11, 12, 2);
      if (!explored)
        glow(
          c,
          { x: x + a + 5, y: y + 12 },
          19 + Math.sin(t * 6 + a) * 3,
          "#ffab4a5e",
        );
    }
    for (let i = 0; i < 6; i++) {
      const a = x - 55 + i * 18;
      line("#244738", a, y - 6, a + wind * 2, y + 6 + (i % 3) * 4);
      box("#597447", a + wind * 2 - 2, y + 5 + (i % 3) * 4, 4, 3);
    }
    if (fx && explored) smoke(x - 5, y - 64, t);
    if (w.zone === 3) {
      rect(c, "#ec6862", x - 4, y - 57, 8, 25);
      rect(c, "#ec6862", x - 13, y - 49, 26, 8);
    }
    if (w.zone === 8) {
      rect(c, "#101527", x - 25, y - 52, 50, 20);
      c.fillStyle = "#7dfff4";
      c.fillText("X-17", x, y - 37);
    }
    rect(c, "#0a1420", x - 8, y + 6, 17, 28);
    rect(
      c,
      w.current.explored.includes(obstacles.indexOf(o)) ? "#44555c" : "#ffbc4e",
      x + 2,
      y + 17,
      3,
      3,
    );
  }
  if (o.kind === "tower") {
    rect(c, "#101926", x - 23, y - 20, 46, 32);
    for (const d of [-14, 10]) rect(c, "#96a6a4", x + d, y - 58, 5, 62);
    for (let j = 0; j < 4; j++)
      rect(c, "#47586a", x - 16, y - 19 - j * 11, 34, 5);
    rect(c, "#131b28", x - 9, y - 69, 19, 18);
    const live = w.wave || w.current.restored;
    const color = live ? ice : gold;
    for (let i = 0; i < 4; i++) {
      line("#697582", x - 12, y - 14 - i * 12, x + 11, y - 25 - i * 12);
      box(
        i <= cycle(t * (live ? 1.8 : 0.6)) * 4 ? color : "#283848",
        x - 1,
        y - 18 - i * 11,
        3,
        3,
      );
    }
    if (fx) {
      c.save();
      c.translate(x, y - 61);
      c.rotate(t * (live ? 1.6 : 0.65));
      const beam = c.createLinearGradient(0, 0, 140, 0);
      beam.addColorStop(0, color + "66");
      beam.addColorStop(1, color + "00");
      c.fillStyle = beam;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(140, -22);
      c.lineTo(140, 22);
      c.fill();
      c.restore();
    }
    box("#811f23", x - 1, y - 80, 2, 12);
    box(cycle(t) < 0.3 ? "#ff6652" : "#893036", x - 2, y - 82, 4, 3);

    rect(c, color, x - 6, y - 66, 13, 10);
    rect(c, color, x - 9, y - 11, 18, 4);
    glow(c, { x, y: y - 60 }, 48 + 7 * Math.sin(w.time * 5), color + "aa");
  }
}
export function render(
  c: C,
  w: World,
  map: HTMLCanvasElement,
  cam: Point,
  fx: boolean,
  m: Motion,
) {
  const W = c.canvas.width,
    H = c.canvas.height,
    p = w.hero;
  const x = Math.round(cam.x - W / 2),
    y = Math.round(cam.y - H / 2);
  rect(c, "#050c15", 0, 0, W, H);
  c.save();
  c.translate(-x, -y);
  c.drawImage(map, 0, 0);
  const visible = (a: Point) =>
    a.x > x - 80 && a.x < x + W + 80 && a.y > y - 40 && a.y < y + H + 110;
  if (fx) {
    for (const o of obstacles) {
      if (
        !w.light ||
        !visible(o) ||
        distance(o, p) > w.radius ||
        Math.cos(angle(p, o) - w.facing) < 0.73
      )
        continue;
      const end = offset(o, Math.min(112, 24 + o.h * 2), angle(p, o));
      const a = angle(p, o) + Math.PI / 2,
        l = offset(o, o.w, a),
        r = offset(o, -o.w, a),
        L = offset(end, o.w * 1.5, a),
        R = offset(end, -o.w * 1.5, a);
      c.fillStyle = "#00071a73";
      c.beginPath();
      c.moveTo(l.x, l.y);
      c.lineTo(L.x, L.y);
      c.lineTo(R.x, R.y);
      c.lineTo(r.x, r.y);
      c.fill();
    }
    for (let i = 0; i < 11; i++) {
      const a = 118 + i * 131,
        b = 112 + ((i * 271) % 1000);
      if (!visible({ x: a, y: b })) continue;
      const { oval, box } = brush(c);
      oval("#093043ad", a, b, 28, 8);
      for (let j = 0; j < 3; j++) {
        const u = cycle(w.time * 0.84 + j * 0.33 + i * 0.47);
        const lit = distance(p, { x: a, y: b }) < 110 && w.light;
        box(
          lit ? "#dfc489" : "#436e80",
          a - 12 + Math.sin(i + j + w.time * 2) * 8,
          b + j * 3 - 4,
          18 - j * 4,
          1,
        );
        c.strokeStyle = "rgba(183,224,255," + (1 - u) * 0.5 + ")";
        c.beginPath();
        c.ellipse(a + j * 11 - 10, b, 8 * u, 3 * u, 0, 0, 7);
        c.stroke();
      }
    }
  }
  for (const n of w.current.nodes)
    if (visible(n) && n.until <= w.time) resource(c, w, n);
  if (fx) {
    for (let i = 0; i < w.trail.length - 1; i++) {
      const q = w.trail[i],
        next = w.trail[i + 1];
      if (distance(q, next) < 1) continue;
      c.save();
      c.globalAlpha = ((i + 1) / w.trail.length) * 0.52;
      c.translate(q.x, q.y);
      c.rotate(angle(q, next));
      rect(c, w.zone === 7 ? "#375375" : "#071422", 0, i % 2 ? 3 : -6, 6, 3);
      c.restore();
    }
    for (let i = 0; i < 180; i++) {
      const a = (i * 173) % width,
        b = (i * 419) % height;
      if (
        !visible({ x: a, y: b }) ||
        Math.abs(a - 800) < 75 ||
        Math.abs(b - 630) < 63
      )
        continue;
      const wind = Math.sin(w.time * 2 + i);
      for (let j = -1; j <= 1; j++) {
        const dx = a + j * 4;
        rect(c, "#173635", dx, b, 2, 6);
        rect(c, "#609069", dx + wind + j, b - 3, 2, 5);
      }
      if (i % 4 === 0) {
        const q = {
          x: a + Math.sin(w.time + i) * 13,
          y: b + Math.cos(w.time + i) * 8,
        };
        glow(c, q, 12, "#ddee6466");
        rect(c, "#ecf698", q.x, q.y, 2, 2);
      }
    }
  }
  for (const l of w.loot) if (visible(l)) pickup(c, w, l);
  if (w.ghost.length) {
    c.save();
    c.globalAlpha = 0.37;
    const q = w.ghost[Math.floor(w.time * 6) % w.ghost.length];
    c.translate(q.x - p.x, q.y - p.y);
    hero(c, w, m, false, true);
    c.restore();
  }
  if (w.pet >= 0) companion(c, w, m);
  const settler = { x: 730, y: 630 };
  const list = [...obstacles, ...w.enemies, ...w.current.base, p, trader];
  if (!w.current.record) list.push(archive);
  if (w.survivor) list.push(w.survivor);
  if (w.current.settler >= 0) list.push(settler);
  const depth = (o: Point) =>
    "id" in o && [18, 22].includes(Number(o.id)) ? -1 : o.y;
  for (const o of list.filter(visible).sort((a, b) => depth(a) - depth(b))) {
    if ("kind" in o) prop(c, o as (typeof obstacles)[number], w, fx);
    else if ("species" in o) {
      const e = o as Enemy;
      if (e.species === 5 && distance(e, p) > 72)
        pickup(c, w, { x: e.x, y: e.y, kind: "fuse" });
      else if (e.species !== 6 || w.light) foe(c, w, e, m);
    } else if ("id" in o) structure(c, o as Structure, w, m, fx);
    else if (o === p) hero(c, w, m, fx);
    else if (o === archive) terminal(c, w, o);
    else
      npc(
        c,
        w,
        o,
        o === trader ? "merchant" : o === settler ? "settler" : "lost",
      );
  }
  if (fx) {
    m.draw(c, w);
    if (w.debris && w.time - w.debris.time >= 0 && w.time - w.debris.time < 1) {
      const u = w.time - w.debris.time;
      c.globalAlpha = 1 - u * u;
      for (let i = 0; i < 24; i++) {
        const a = i * 2.4,
          travel = u * (1 - 0.44 * u);
        const height = Math.abs(Math.sin(u * Math.PI * 2)) * (1 - u) * 30;
        rect(
          c,
          i % 2 ? "#bd875a" : "#7e919d",
          w.debris.x + Math.cos(a) * travel * 73,
          w.debris.y + Math.sin(a) * travel * 37 - height,
          3 + (i % 4),
          3,
        );
      }
      c.globalAlpha = 1;
    }
  }
  const dark = c.createRadialGradient(p.x, p.y, 28, p.x, p.y, w.radius * 1.55);
  dark.addColorStop(0, "#030c2000");
  dark.addColorStop(0.65, "#03102980");
  dark.addColorStop(1, "#010917ed");
  c.fillStyle = w.event === 6 ? "#ffda8030" : dark;
  c.fillRect(x, y, W, H);
  if (w.light) {
    c.save();
    c.globalCompositeOperation = "lighter";
    c.beginPath();
    c.moveTo(p.x, p.y);
    c.arc(p.x, p.y, w.radius, w.facing - 0.7, w.facing + 0.7);
    c.closePath();
    c.clip();
    glow(c, p, w.radius, w.uv > w.time ? "#924fff99" : "#ffd98966");
    c.restore();
  }
  glow(c, p, 74, "#ffb13622");
  glow(c, { x: 729, y: 667 }, 105 + Math.sin(w.time * 8) * 5, "#ff711787");
  glow(c, { x: 729, y: 667 }, 42, "#ffce4277");
  if (fx) {
    for (let j = 0; j < 5; j++)
      glow(
        c,
        {
          x: x + ((j * 173 + w.time * 10) % (W + 200)) - 100,
          y: y + ((j * 179) % H),
        },
        140,
        "#b0c9e017",
      );
    if (w.zone === 4 && w.time % 12 < 0.16) rect(c, "#c4eaff88", x, y, W, H);
  }
  if (w.lastCast && w.time - w.lastCast < 0.6) {
    c.strokeStyle = "#95f9f6";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(p.x, p.y, (w.time - w.lastCast) * 310, 0, 7);
    c.stroke();
  }
  if (w.hurt > 0 && w.hurt < 0.63) rect(c, "#ff312119", x, y, W, H);
  if (w.event === 0) rect(c, "#bb000032", x, y, W, H);
  if (w.vitals.fear >= 90)
    for (let i = 0; i < 4; i++)
      glow(c, offset(p, 66 + i * 15, i * 2 + w.time * 0.4), 11, "#ff0045bb");
  for (const b of w.current.base.filter(visible))
    if (b.id === 0 || (b.id === 7 && w.powered)) glow(c, b, 125, "#ffbc4a88");
  if (w.build >= 0) {
    const q = w.preview;
    c.save();
    c.globalAlpha = 0.7;
    structure(
      c,
      {
        ...q,
        id: w.build,
        open: false,
        level: 1,
        hp: 100,
        stock: {},
        due: w.time + 35,
      },
      w,
      m,
      false,
    );
    c.restore();
    rect(c, w.canBuild ? "#44ffc486" : "#ff434588", q.x - 15, q.y - 15, 30, 30);
  }
  if (w.lastHit && w.time - w.lastHit.time < 0.55) {
    c.font = "bold 14px monospace";
    c.fillStyle = "#fff";
    c.textAlign = "center";
    c.fillText(
      "-" + w.lastHit.amount,
      w.lastHit.x,
      w.lastHit.y - 38 - (w.time - w.lastHit.time) * 45,
    );
  }
  if (w.current.restored || w.wave) glow(c, beacon, 230, "#46ffe742");
  const target = w.wave
    ? w.enemies.slice().sort((a, b) => distance(a, p) - distance(b, p))[0]
    : w.target;
  if (target && distance(target, p) > 44) {
    const t = angle(p, target),
      a = offset(p, Math.min(distance(p, target) - 20, W * 0.31, H * 0.28), t);
    c.save();
    c.translate(a.x, a.y);
    c.rotate(t);
    c.fillStyle = w.wave ? "#ff615c" : "#ffc45b";
    c.beginPath();
    c.moveTo(7, 0);
    c.lineTo(-4, -6);
    c.lineTo(-1, 0);
    c.lineTo(-4, 6);
    c.fill();
    c.restore();
  }
  c.restore();
  if (fx && w.zone === 2)
    for (let i = 0; i < 24; i++)
      rect(
        c,
        "#71cfff30",
        (i * 89 + Math.sin(w.time + i) * 13) % W,
        (i * 47) % H,
        18,
        1,
      );
  if (fx && w.zone === 7) {
    for (let i = 0; i < 150; i++)
      rect(
        c,
        "#fff9eb99",
        (i * 71 + w.time * 11) % W,
        (i * 17 + w.time * 40) % H,
        2,
        2,
      );
  } else if (fx && w.zone % 2 === 0)
    for (let i = 0; i < 100; i++)
      rect(
        c,
        "#ade3ff44",
        (W + ((i * 71 - w.time * 39) % W)) % W,
        (i * 131 + w.time * 182) % H,
        1,
        5,
      );
}
