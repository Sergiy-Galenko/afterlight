import { width, height, colors } from "@afterlight/core";
import { CanvasTexture } from "three";
import { rect, glow } from "./pixels";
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
      }
    }
  for (let i = 0; i < 37000; i++) {
    const x = random() * width,
      y = random() * height;
    rect(
      c,
      random() < 0.5 ? "#011a2540" : "#94b69523",
      x,
      y,
      2 + Math.floor(random() * 6),
      2,
    );
    if (i % 6 === 0 && Math.abs(x - 800) > 70 && Math.abs(y - 630) > 65) {
      for (let j = 0; j < 5; j++)
        rect(
          c,
          j % 2 ? "#46736070" : "#142e3377",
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
  // Weathered asphalt, worn lane markings and raised kerb seams.
  for (const horizontal of [false, true]) {
    c.save();
    c.translate(800, 630);
    if (horizontal) c.rotate(Math.PI / 2);
    for (const side of [-1, 1]) {
      for (let z = -810; z < 810; z += 21) {
        if (Math.abs(z) < 58) continue;
        rect(
          c,
          random() < 0.25 ? "#40525c" : "#697577",
          side * 52 - 3,
          z,
          6,
          20,
        );
        rect(c, "#172130", side * 48, z, 2, 20);
        rect(c, "#ae9967", side * 40, z, 1, 20);
        if (z % 2) rect(c, "#d9ac62", side * 3, z, 2, 18);
      }
    }
    for (let i = -3; i <= 3; i++) rect(c, "#b7baab70", i * 11 - 3, 58, 6, 18);
    c.restore();
  }
  for (let i = 0; i < 1800; i++) {
    let x = random() * width,
      y = random() * height;
    c.beginPath();
    c.moveTo(x, y);
    for (let j = 0; j < 4; j++) {
      x += random() * 12 - 6;
      y += random() * 5;
      c.lineTo(x, y);
    }
    c.strokeStyle = "#0c142855";
    c.lineWidth = 0.75;
    c.stroke();
  }
  const texture = new CanvasTexture(el);
  texture.anisotropy = 4;
  return texture;
}
