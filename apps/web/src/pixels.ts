import type { Point } from "@afterlight/core";
export type Canvas = CanvasRenderingContext2D;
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
