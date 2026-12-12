import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowLeft,
  ArrowRight,
  X,
  KeyRound,
  DoorOpen,
  UserRound,
  Box,
} from "lucide-react";
import { type Campaign, label } from "@afterlight/core";
import { use, tone, save } from "./state";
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
        <div className="maze">
          {row.split("").map((v, i) => (
            <span
              key={i}
              className={v === "#" ? "solid" : ""}
              style={{
                opacity:
                  Math.abs((i % 11) - (at % 11)) +
                    Math.abs(Math.floor(i / 11) - Math.floor(at / 11)) <
                  4
                    ? 1
                    : 0.24,
              }}
            >
              {i === at ? (
                <UserRound className="walker" />
              ) : v === "K" && !key ? (
                <KeyRound className="maze-key" />
              ) : v === "E" ? (
                key && path ? (
                  <Box className="maze-key" />
                ) : (
                  <DoorOpen className={key ? "maze-key" : ""} />
                )
              ) : null}
            </span>
          ))}
        </div>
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
