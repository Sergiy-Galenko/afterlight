import {
  beacon,
  width,
  height,
  obstacles,
  World,
  Point,
  Enemy,
  angle,
  distance,
  offset,
} from "@afterlight/core";
type C = CanvasRenderingContext2D;
function rect(c: C, color: string, x: number, y: number, w: number, h: number) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}
function glow(c: C, p: Point, r: number, color: string) {
  const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "transparent");
  c.fillStyle = g;
  c.fillRect(p.x - r, p.y - r, r * 2, r * 2);
}
export function ground() {
  const el = document.createElement("canvas");
  el.width = width;
  el.height = height;
  const c = el.getContext("2d")!;
  let seed = 17;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  rect(c, "#203d40", 0, 0, width, height);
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
const hood = [
  "    kkkkkk    ",
  "   kttttttk   ",
  "  ktggggggtk  ",
  "  kggddddggk  ",
  "  kgdkkkkdgk  ",
  "  kgkcyycykk  ",
  "   kdkddkdk   ",
  "  krrrrrrok   ",
  " krroooorrkk  ",
  " krkgttggkgtk ",
  "krkkgdtdgkdgk ",
  "  ykgdtdgkky  ",
  "   kbbbybk    ",
  "   kddkkdk    ",
];
const beast = [
  "  a      a   ",
  "  aa    aa   ",
  "  kakkkkak   ",
  " kdddddddk   ",
  "kddaaaaaddk  ",
  "kdkrrkrrkdk  ",
  "kdkakkkakdk  ",
  " kdkwwwkdk   ",
  " akddddkka   ",
  "adkkddkkdda  ",
  "wakakkakaww  ",
  "  kdk kdk    ",
];
function actor(c: C, w: World, e?: Enemy) {
  const p = e || w.hero,
    walking = e ? e.state !== "attack" : w.walking;
  const n = walking ? Math.round(Math.sin(w.time * 15) * 2) : 0;
  c.save();
  c.translate(Math.round(p.x), Math.round(p.y));
  c.fillStyle = "#05121ca8";
  c.beginPath();
  c.ellipse(0, 3, 17, 7, 0, 0, Math.PI * 2);
  c.fill();
  if (!e && Math.cos(w.facing) < 0) c.scale(-1, 1);
  if (!e && w.hp === 0) c.rotate(Math.PI / 2);
  const colors: Record<string, string> = {
    k: "#08111e",
    g: "#47576a",
    t: "#839797",
    d: e ? "#241832" : "#253043",
    c: "#42fdf6",
    y: "#ffe3a1",
    b: "#875434",
    r: e ? "#ff354a" : "#e64b19",
    o: "#ff952e",
    a: e?.hunter ? "#b33f49" : "#68577e",
    w: "#ffe3cb",
  };
  for (const i of [-1, 1]) rect(c, "#0b131e", i * 6 - 4, -7, 8, 10 + n * i);
  const rows = e ? beast : hood;
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++)
      if (row[x] !== " ")
        rect(
          c,
          (e ? e.hit > 0 : w.hurt > 0.44 && w.hurt < 0.63)
            ? "#ffb7a4"
            : colors[row[x]],
          x * 2 - 13,
          2 * (y - rows.length) - 4 - Math.abs(n),
          2,
          2,
        );
  });
  c.restore();
  if (e) {
    glow(c, { x: p.x, y: p.y - 17 }, 17, "#ff134554");
    if (e.hp < (e.hunter ? 86 : 60)) {
      rect(c, "#180916", p.x - 14, p.y - 36, 28, 3);
      rect(
        c,
        "#f45b55",
        p.x - 14,
        p.y - 36,
        Math.ceil((28 * e.hp) / (e.hunter ? 86 : 60)),
        3,
      );
    }
  } else {
    c.save();
    c.translate(p.x, p.y - 10);
    c.rotate(w.facing);
    if (w.swing > 0.15 || w.guard) {
      c.strokeStyle = w.guard ? "#72f4ff" : "#ffefbf";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 0, w.guard ? 25 : 62, -1.3, 1.3);
      c.stroke();
      if (!w.guard) c.rotate(1.25 - (w.swing - 0.15) * 11);
    }
    rect(c, "#774939", 11, -2, 10, 5);
    rect(c, "#f6b659", 19, -5, 3, 11);
    rect(c, "#b6dce1", 22, -2, 22, 4);
    rect(c, "white", 24, -2, 22, 2);
    c.restore();
  }
}
function prop(c: C, o: (typeof obstacles)[number], w: World) {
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
    glow(c, { x: x + 38, y: y - 8 }, 27, "#ff943b88");
  }
  if (o.kind === "fire") {
    rect(c, "#151d29", x - 10, y - 18, 21, 26);
    for (let j = 0; j < 3; j++)
      rect(c, "#704439", x - 11, y - j * 10 + 4, 23, 3);
    for (let j = 0; j < 9; j++) {
      const h = 9 + Math.round(7 * Math.sin(j * 7 + w.time * 12));
      rect(c, "#ff5716", x - 9 + j * 2, y - 16, 4, -h - 4);
      rect(c, "#ffd865", x - 9 + j * 2, y - 16, 3, -h);
      rect(
        c,
        "#ffe494",
        x + Math.sin(w.time * 2 + j) * 11,
        y - 30 - ((w.time * 24 + j * 5) % 40),
        2,
        2,
      );
    }
  }
  if (o.kind === "tree") {
    rect(c, "#171e27", x - 6, y - 54, 13, 59);
    rect(c, "#554439", x - 5, y - 35, 4, 38);
    for (let j = 0; j < 4; j++) {
      for (let k = 0; k < 10; k++) {
        const b = 9 - j * 2 + k * 2;
        rect(
          c,
          k < 3 ? "#29564e" : k < 7 ? "#123c3b" : "#0c262e",
          x - b,
          y - 47 - j * 15 + k * 3,
          b * 2,
          4,
        );
        rect(c, "#396458", x - b, y - 47 - j * 15 + k * 3, 5, 3);
      }
    }
  }
  if (o.kind === "rock") {
    rect(c, "#1c2833", x - 17, y - 13, 36, 22);
    rect(c, "#526371", x - 12, y - 18, 25, 15);
    rect(c, "#788585", x - 12, y - 18, 15, 4);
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
  if (o.kind === "tower") {
    rect(c, "#101926", x - 23, y - 20, 46, 32);
    for (const d of [-14, 10]) rect(c, "#96a6a4", x + d, y - 58, 5, 62);
    for (let j = 0; j < 4; j++)
      rect(c, "#47586a", x - 16, y - 19 - j * 11, 34, 5);
    rect(c, "#131b28", x - 9, y - 69, 19, 18);
    const color = w.wave ? "#55ffee" : "#ffad32";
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
  for (const l of w.loot.filter(visible)) {
    const color =
      l.kind === "fuse" ? "#ffbc44" : l.kind === "med" ? "#ff6961" : "#40fceb";
    glow(c, l, 34, color + "66");
    const h = l.y + Math.sin(w.time * 3 + l.x) * 2;
    rect(c, "#0a1622", l.x - 10, h - 10, 20, 17);
    rect(c, color, l.x - 9, h - 9, 18, 3);
    rect(c, color, l.x - 2, h - 7, 4, 11);
    if (l.kind === "med") rect(c, color, l.x - 5, h - 3, 10, 3);
  }
  const list = [...obstacles, ...w.enemies, p]
    .filter(visible)
    .sort((a, b) => a.y - b.y);
  for (const o of list)
    if ("kind" in o) prop(c, o as (typeof obstacles)[number], w);
    else actor(c, w, o === p ? undefined : (o as Enemy));
  const dark = c.createRadialGradient(p.x, p.y, 28, p.x, p.y, w.radius * 1.55);
  dark.addColorStop(0, "#030c2000");
  dark.addColorStop(0.65, "#03102980");
  dark.addColorStop(1, "#010917ed");
  c.fillStyle = dark;
  c.fillRect(x, y, W, H);
  if (w.light) {
    c.save();
    c.globalCompositeOperation = "lighter";
    c.beginPath();
    c.moveTo(p.x, p.y);
    c.arc(p.x, p.y, w.radius, w.facing - 0.7, w.facing + 0.7);
    c.closePath();
    c.clip();
    glow(c, p, w.radius, "#ffd98966");
    c.restore();
  }
  glow(c, p, 74, "#ffb13622");
  glow(c, { x: 729, y: 667 }, 105 + Math.sin(w.time * 8) * 5, "#ff711787");
  glow(c, { x: 729, y: 667 }, 42, "#ffce4277");
  if (w.wave) glow(c, beacon, 230, "#46ffe742");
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
  if (fx)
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
