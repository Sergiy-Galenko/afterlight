import type { Point } from "@afterlight/core";
export type Canvas = CanvasRenderingContext2D;
export const ink = "#091422",
  gold = "#ffbc55",
  ice = "#85fff0",
  steel = "#657e90",
  wood = "#93573c";
export const unit = (n: number) => Math.max(0, Math.min(1, n));
export const cycle = (time: number) => time - Math.floor(time);
export const frame = (t: number, fps = 14) => Math.floor(t * fps) / fps;
export const phase = (q: Point) => ((q.x * 13 + q.y * 7) % 211) / 29;
export function rect(
  c: Canvas,
  color: string,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
export function glow(c: Canvas, p: Point, r: number, color: string) {
  if (r <= 0) return;
  const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "transparent");
  c.fillStyle = g;
  c.fillRect(p.x - r, p.y - r, r * 2, r * 2);
}
export function brush(c: Canvas) {
  const box = (color: string, x: number, y: number, w: number, h: number) =>
    rect(c, color, x, y, w, h);
  const line = (
    color: string,
    x: number,
    y: number,
    X: number,
    Y: number,
    size = 2,
  ) => {
    const steps = Math.ceil(Math.max(Math.abs(x - X), Math.abs(y - Y))) || 1;
    c.fillStyle = color;
    for (let i = 0; i <= steps; i++)
      c.fillRect(
        Math.round(x + ((X - x) * i) / steps),
        Math.round(y + ((Y - y) * i) / steps),
        size,
        size,
      );
  };
  const oval = (color: string, x: number, y: number, w: number, h: number) => {
    c.beginPath();
    c.ellipse(Math.round(x), Math.round(y), w, h, 0, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  };
  const light = (color: string, x: number, y: number, r: number) =>
    glow(c, { x, y }, r, color);
  const shine = (x: number, y: number, t: number, color = "#fff4cb") => {
    const n = Math.round(Math.max(0, Math.cos(t * 3)) ** 12 * 4);
    if (n) {
      box(color, x - n, y, 2 * n + 1, 1);
      box(color, x, y - n, 1, 2 * n + 1);
    }
  };
  const smoke = (x: number, y: number, t: number, count = 5) => {
    const alpha = c.globalAlpha;
    for (let i = 0; i < count; i++) {
      const u = cycle(t * 0.52 + i / count),
        r = 3 + u * 6;
      c.globalAlpha = alpha * (1 - u) * 0.4;
      box(
        "#bdced1",
        x + Math.sin(t * 3 + i * 5) * u * 7 + u * u * 10 - r / 2,
        y - u * 34,
        r,
        r * 0.8,
      );
    }
    c.globalAlpha = alpha;
  };
  const flame = (x: number, y: number, t: number, r = 9) => {
    light("#ff721f8a", x, y - 6, r * 4 + 3 * Math.sin(t * 7));
    for (let j = -r; j <= r; j += 2) {
      const h =
        (r - Math.abs(j) * 0.74) *
        (1.6 +
          0.6 * Math.sin(t * 16 + j * 0.8) +
          0.44 * Math.sin(j * 1.7 - t * 9));
      box("#ff5b21", x + j, y - h, 3, h + 2);
      box("#ffad24", x + j, y - h * 0.75, 3, h * 0.75 + 2);
      box("#ffec95", x + j, y - h * 0.4, 3, h * 0.4 + 1);
    }
    for (let i = 0; i < 7; i++) {
      const a = cycle(t * 0.8 + i * 0.373);
      box(
        i % 2 ? gold : "#ffefb7",
        x + Math.sin(t * 3 + i * 27) * r + a * a * 8,
        y - r - a * 30,
        1,
        2,
      );
    }
  };
  return { box, line, oval, light, shine, smoke, flame };
}
