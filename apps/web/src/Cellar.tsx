import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ArrowLeft, ArrowRight, X } from "lucide-react";
import { type Campaign, label } from "@afterlight/core";
import { use, tone, save } from "./state";
import { Volume, cyan, gold, steel, dark, sin } from "./volume";
import { Motion } from "./motion";
import { person } from "./actors";

function Maze({
  w,
  row,
  at,
  unlocked,
}: {
  w: Campaign;
  row: string;
  at: number;
  unlocked: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef({ at, unlocked });
  useEffect(() => {
    state.current = { at, unlocked };
  }, [at, unlocked]);
  useEffect(() => {
    const el = canvas.current!,
      v = new Volume(el),
      m = new Motion();
    const resize = () => v.resize(el.clientWidth, el.clientHeight);
    const observer = new ResizeObserver(resize);
    resize();
    observer.observe(el);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const x = (i: number) => ((i % 11) - 5) * 28,
      z = (i: number) => (Math.floor(i / 11) - 4) * 28;
    const p = { x: x(12), y: z(12) },
      local = { x: 0, y: 0 };
    v.camera.position.set(0, 375, 180);
    v.camera.lookAt(0, 0, 10);
    const { box } = v;
    v.renderer.setAnimationLoop((ms) => {
      const { at, unlocked } = state.current,
        t = reduced ? 0 : ms / 1000;
      p.x += (x(at) - p.x) * (reduced ? 1 : 0.28);
      p.y += (z(at) - p.y) * (reduced ? 1 : 0.28);
      v.begin(p, 157);
      v.u.air.value.set(0.07, 0.14, 0.21);
      v.lamp(p.x, 26, p.y, 118, 0xffb648, 0.86);
      box(dark, 0, -6, 0, 311, 9, 254);
      for (let i = 0; i < row.length; i++) {
        const c = row[i],
          a = x(i),
          b = z(i);
        if (c === "#") {
          box(0x33475c, a, 6, b, 27, 14, 27);
          box(steel, a, 14, b, 27, 3, 27);
          if (i % 4 === 0) box(cyan, a, 12, b + 13, 14, 2, 2, 0, 0, 0, 0.6);
        } else {
          box(0x263443, a, -1, b, 27, 2, 27);
          if (c === "K" && !unlocked) {
            const h = 9 + 2 * sin(t * 4);
            v.ring(gold, a - 5, h, b, 11);
            box(gold, a + 5, h, b, 12, 2, 2, 0, 0, 0, 1);
            box(gold, a + 9, h, b + 2, 2, 2, 6, 0, 0, 0, 1);
            v.glow(gold, a, h, b, 23);
          }
          if (c === "E") {
            const tint = unlocked ? cyan : 0xff5333;
            box(dark, a, 9, b, 23, 20, 8);
            for (const k of [-1, 1])
              box(tint, a + 10 * k, 9, b + 4, 3, 18, 3, 0, 0, 0, 1);
            box(tint, a, 19, b, 23, 3, 9, 0, 0, 0, 1);
            v.glow(tint, a, 12, b + 6, 24);
          }
        }
      }
      v.group(
        p.x,
        0,
        p.y,
        w.facing - 1.57,
        () => person(v, w, m, local, "hero", true),
        0.75,
      );
      v.draw(false);
    });
    return () => {
      observer.disconnect();
      v.renderer.setAnimationLoop(null);
      v.dispose();
    };
  }, [w, row]);
  return (
    <canvas
      className="maze"
      ref={canvas}
      aria-label={
        use.getState().english ? "Underground maze" : "Підземний лабіринт"
      }
    />
  );
}
const layouts = [
  [
    "###########",
    "#...#....K#",
    "###.#.#####",
    "#...#.....#",
    "#.#####.#.#",
    "#.......#.#",
    "#.######..#",
    "#.......#E#",
    "###########",
  ],
  [
    "###########",
    "#...#....E#",
    "#.#.###.#.#",
    "#.#.....#.#",
    "#.#######.#",
    "#...#.....#",
    "###.#.#####",
    "#K........#",
    "###########",
  ],
];
export default function Cellar({
  w,
  path,
  back,
}: {
  w: Campaign;
  path: number;
  back: () => void;
}) {
  const en = use().english,
    t = (s: string) => label(s, en);
  const [at, set] = useState(12),
    [key, found] = useState(false),
    [moves, step] = useState(0);
  const row = layouts[path].join("");
  function go(d: number) {
    const i = at + d;
    if (row[i] === "#") return;
    if (row[i] === "E") {
      if (key) {
        w.search(path);
        save(w);
        tone(750, 0.4);
        back();
      } else tone(85);
      return;
    }
    if (row[i] === "K") {
      found(true);
      tone(670);
    } else tone(170, 0.05);
    set(i);
    step(moves + 1);
  }
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const dir: Record<string, number> = {
        ArrowUp: -11,
        KeyW: -11,
        ArrowLeft: -1,
        KeyA: -1,
        ArrowRight: 1,
        KeyD: 1,
        ArrowDown: 11,
        KeyS: 11,
      };
      if (dir[e.code]) go(dir[e.code]);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return (
    <div className="veil">
      <section className="panel cellar">
        <header>
          {t(path ? "Бункер|Bunker" : "Підвал|Cellar")} · {moves}
          <button onClick={back}>
            <X />
          </button>
        </header>
        <p>
          {t(
            !key
              ? "Знайди ключ. Рухайся WASD або стрілками.|Find the key. Use WASD or arrows."
              : path
                ? "Знайди схованку.|Find the cache."
                : "Знайди вцілілого.|Find the survivor.",
          )}
        </p>
        <Maze w={w} at={at} unlocked={key} row={row} />
        <div className="row">
          {[ArrowLeft, ArrowUp, ArrowDown, ArrowRight].map((Icon, i) => (
            <button key={i} onClick={() => go([-1, -11, 11, 1][i])}>
              <Icon />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
