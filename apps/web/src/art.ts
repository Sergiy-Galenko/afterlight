import {
  beacon,
  width,
  height,
  obstacles,
  Campaign as World,
  colors,
  trader,
  archive,
  creatures,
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
export function actor(c: C, w: World, e?: Enemy) {
  const p = e || w.hero,
    walking = e ? e.state !== "attack" : w.walking;
  const n = walking ? Math.round(Math.sin(w.time * 15) * 2) : 0;
  c.save();
  c.translate(Math.round(p.x), Math.round(p.y));
  c.fillStyle = "#05121ca8";
  c.beginPath();
  c.ellipse(0, 3, 17, 7, 0, 0, Math.PI * 2);
  c.fill();
  if (e && e.species >= 10) c.scale(1.85, 1.85);
  if (!e && w.riding) {
    const width = [24, 32, 40, 50, 43, 31, 41][w.vehicle];
    for (const x of [-width + 6, width - 6]) {
      c.beginPath();
      c.arc(x, 3, 9, 0, 7);
      c.fillStyle = "#040c18";
      c.fill();
      rect(c, "#637581", x - 3, 0, 6, 6);
    }
    rect(c, w.paint, -width, -7, width * 2, 9);
    if (w.vehicle >= 2) {
      rect(c, w.paint, -width, -18, width * 2, 19);
      rect(c, "#153849", -width + 5, -17, width * 2 - 10, 11);
      rect(c, "#ffe4a6", width - 4, -8, 5, 5);
    }
    if (w.vehicle === 3) rect(c, "#594638", -48, -25, 25, 20);
    if (w.vehicle === 4) rect(c, "#71cef2", -35, 5, 70, 5);
  }
  if (!e && Math.cos(w.facing) < 0) c.scale(-1, 1);
  if (!e && w.hp === 0) c.rotate(Math.PI / 2);
  const colors: Record<string, string> = {
    k: "#08111e",
    g: !e && w.stat(0) ? "#708b96" : "#47576a",
    t: "#839797",
    d: e ? "#241832" : "#253043",
    c: "#42fdf6",
    y: w.skin,
    b: "#875434",
    r: e ? "#ff354a" : w.scarf,
    o: "#ff952e",
    a: e
      ? ([
          "#68577e",
          "#b33f49",
          "#536dd4",
          "#ff975f",
          "#40bb9d",
          "#e6c279",
          "#8597c4",
          "#ae57ab",
          "#e4d7c0",
          "#46ab62",
        ][e.species] ?? "#ff8553")
      : "#68577e",
    w: "#ffe3cb",
  };
  for (const i of [-1, 1]) rect(c, "#0b131e", i * 6 - 4, -7, 8, 10 + n * i);
  const rows = e
    ? beast
    : hood.map((row, i) =>
        i === 5 && Math.sin(w.facing) < -0.5 ? "  kggggggggk  " : row,
      );
  if (!e && w.stat(1)) rect(c, "#875434", -18, -22, 8, 16);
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
  if (!e && w.style) {
    rect(c, w.hair, -10, -33, 21, 9);
    if (w.style === 1) {
      rect(c, w.hair, -12, -30, 5, 16);
      rect(c, w.hair, 8, -30, 5, 16);
    } else
      for (let i = 0; i < 5; i++)
        rect(c, w.hair, -10 + i * 4, -35 - (i % 2) * 2, 2, 6);
  }
  if (!e && w.stat(3)) rect(c, "#8afff9", 0, -23, 10, 4);
  if (e && e.species >= 10)
    for (let i = -1; i <= 1; i++)
      rect(
        c,
        e.phase ? "#f46755" : "#ffca55",
        i * 6 - 2,
        -31 - (i % 2) * 2,
        4,
        8,
      );
  c.restore();
  if (e) {
    if (e.species >= 10) {
      c.fillStyle = "#ffcc91";
      c.font = "bold 11px sans-serif";
      c.textAlign = "center";
      c.fillText(creatures[e.species] + " " + e.hp, p.x, p.y - 61);
    }
    glow(c, { x: p.x, y: p.y - 17 }, 17, "#ff134554");
    if (e.hp < e.maxHp) {
      rect(c, "#180916", p.x - 14, p.y - 36, 28, 3);
      rect(
        c,
        "#f45b55",
        p.x - 14,
        p.y - 36,
        Math.ceil((28 * e.hp) / e.maxHp),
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
  if (o.kind === "tree" && [2, 4, 5, 8].includes(w.zone)) {
    rect(c, "#141f27", x - 17, y - 41, 34, 52);
    rect(c, w.zone === 8 ? "#497385" : "#705c4b", x - 14, y - 44, 28, 46);
    for (let i = 0; i < 4; i++)
      rect(c, "#24323e", x - 12, y - 38 + i * 9, 25, 4);
    rect(c, w.zone === 8 ? "#4afae8" : "#ff9c50", x - 9, y - 36, 4, 5);
    return;
  }
  if (o.kind === "tree") {
    rect(c, "#171e27", x - 6, y - 54, 13, 59);
    rect(c, "#554439", x - 5, y - 35, 4, 38);
    for (let j = 0; j < 4; j++) {
      for (let k = 0; k < 10; k++) {
        const b = 9 - j * 2 + k * 2;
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
          x - b + Math.round(Math.sin(w.time * 1.5 + x) * j * 0.7),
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
  if (o.kind === "ruin") {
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
  for (const n of w.current.nodes.filter(visible)) {
    if (n.until > w.time) continue;
    const col =
      [
        "#b48354",
        "#97aab3",
        "#50fbef",
        "#fb5c62",
        "#59aafa",
        "#dcc599",
        "#7def85",
        "#b88667",
        "#59c5ce",
        "#577fdc",
        "#bb5b56",
      ][n.id] || "#ffb95a";
    if (n.id === 2 || n.count > 3) glow(c, n, 33, col + "88");
    if (n.id === 8 || n.id === 9) {
      c.fillStyle = "#164963";
      c.beginPath();
      c.ellipse(n.x, n.y, 21, 12, 0, 0, 7);
      c.fill();
      rect(c, "#8aced7", n.x - 12 + Math.sin(w.time * 3) * 4, n.y + 5, 16, 1);
    }
    if (n.id === 10) {
      rect(c, "#8d624c", n.x - 8, n.y - 12, 4, 9);
      rect(c, "#a9815c", n.x, n.y - 12, 4, 9);
    }
    rect(c, "#091725", n.x - 8, n.y - 5, 16, 10);
    rect(c, col, n.x - 6, n.y - 7, 6, 8);
    rect(c, col, n.x + 2, n.y - 4, 4, 6);
    rect(c, "#faf4df", n.x - 5, n.y - 7, 3, 2);
  }
  for (const [i, q] of w.trail.entries())
    if (i % 2 === 0) rect(c, "#07142250", q.x, q.y, 4, 3);
  for (const b of w.current.base.filter(visible)) {
    rect(c, "#081723", b.x - 15, b.y - 11, 30, 23);
    rect(
      c,
      b.open
        ? "#275b46"
        : b.id === 5
          ? "#367657"
          : b.id === 4
            ? "#865334"
            : "#445561",
      b.x - 14,
      b.y - 19,
      28,
      25,
    );
    rect(c, b.open ? "#68e9c2" : "#ffb543", b.x - 14, b.y - 20, 28, 3);
    c.textAlign = "center";
    c.font = "bold 10px monospace";
    c.fillStyle = "#fff9d5";
    c.fillText(
      [
        "*",
        "II",
        "[]",
        "Z",
        "+",
        "Y",
        "G",
        "L",
        "W",
        "T",
        "F",
        "K",
        "X",
        "H",
        "E",
        "%",
        "C",
        "R",
        "_",
        "=",
        "|",
        "<>",
        "--",
        "^",
        "TT",
        "h",
        "S",
      ][b.id],
      b.x,
      b.y - 3,
    );
    if (b.hp < 100 * b.level)
      rect(c, "#ff5744", b.x - 14, b.y - 24, (28 * b.hp) / (100 * b.level), 2);
  }
  if (w.current.settler >= 0) {
    rect(c, "#7288af", 721, 602, 17, 25);
    rect(c, "#f2c494", 724, 597, 11, 9);
  }
  for (const q of [trader, ...(!w.current.record ? [archive] : [])]) {
    rect(c, "#0b1521", q.x - 10, q.y - 26, 20, 30);
    rect(c, q === trader ? "#508576" : "#ce9e65", q.x - 8, q.y - 23, 16, 19);
    rect(c, "#151f2b", q.x - 7, q.y - 19, 14, 6);
    rect(c, "#7af3df", q.x - 3, q.y - 17, 6, 2);
    c.fillStyle = "#aaffdd";
    c.textAlign = "center";
    c.font = "bold 10px monospace";
    c.fillText(q === trader ? "CR" : "X-17", q.x, q.y - 32);
  }
  if (w.pet >= 0) {
    const source = w.trail.at(-3) ?? p;
    const q = {
      x: source.x,
      y:
        source.y +
        (w.pet === 4 || w.pet === 2 ? -23 + 4 * Math.sin(w.time * 5) : 0),
    };
    for (const i of [-1, 1]) {
      rect(c, "#091222", q.x - 21 + i * 6, q.y - 5, 4, 6);
      if (w.pet === 0 || w.pet === 1)
        rect(
          c,
          w.pet ? "#eee5c7" : "#9b703b",
          q.x - 23 + i * 6,
          q.y - 22,
          5,
          8,
        );
      if (w.pet === 2 || w.pet === 4)
        rect(
          c,
          "#69919a",
          q.x - 26 + i * 11,
          q.y - 14 + 4 * Math.sin(w.time * 8),
          11,
          3,
        );
    }
    if (w.pet === 4) glow(c, q, 38, "#3efff966");
    rect(c, "#142031", q.x - 29, q.y - 14, 18, 14);
    rect(
      c,
      ["#d89958", "#ece5cf", "#435984", "#999ad4", "#5cffef", "#ea5ccd"][w.pet],
      q.x - 28,
      q.y - 18,
      16,
      11,
    );
    rect(c, "#111528", q.x - 21, q.y - 15, 6, 3);
  }
  if (w.ghost.length) {
    c.save();
    c.globalAlpha = 0.37;
    const q = w.ghost[Math.floor(w.time * 6) % w.ghost.length];
    c.translate(q.x - p.x, q.y - p.y);
    actor(c, w);
    c.restore();
  }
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
    else if ("species" in o && o.species === 5 && distance(o, p) > 72)
      rect(c, "#ffb653", o.x - 7, o.y - 6, 14, 12);
    else if (!("species" in o && o.species === 6 && !w.light))
      actor(c, w, o === p ? undefined : (o as Enemy));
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
    rect(c, w.canBuild ? "#44ffc486" : "#ff434588", q.x - 15, q.y - 15, 30, 30);
  }
  if (w.lastHit && w.time - w.lastHit.time < 0.55) {
    c.font = "bold 14px monospace";
    c.fillStyle = "#fff";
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
