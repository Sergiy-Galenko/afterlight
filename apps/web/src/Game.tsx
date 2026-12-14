import { useEffect, useRef, useState } from "react";
import { Vector2 } from "three";
import { step, type Campaign } from "@afterlight/core";
import { Sector } from "./sector";
import { refresh, show, tone, touch, use, zoom } from "./state";

export default function Game({ world: w }: { world: Campaign }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    overlay = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const el = canvas.current!;
    if (!el.getContext("webgl2", { antialias: true, alpha: false })) {
      setFailed(true);
      return;
    }
    const scene = new Sector(el, overlay.current!),
      motion = scene.motion;
    const keys = new Set<string>(),
      pointer = new Vector2();
    let mouse = false,
      right = false,
      orbit: number | null = null,
      aiming = false,
      elapsed = 0,
      beat = -1,
      frame = 0,
      dirty = true;
    const resize = new ResizeObserver(() => {
      dirty = true;
    });
    resize.observe(el);
    const events = new AbortController(),
      opts = { signal: events.signal };
    const point = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      pointer.set(
        ((e.clientX - rect.left) * 2) / rect.width - 1,
        1 - ((e.clientY - rect.top) * 2) / rect.height,
      );
      aiming = true;
      touch.aim = NaN;
    };
    let lastX = 0,
      lastY = 0;
    el.addEventListener(
      "pointerdown",
      (e) => {
        if (use.getState().screen !== "play") return;
        el.setPointerCapture(e.pointerId);
        if (e.button === 1 || e.pointerType === "touch") {
          e.preventDefault();
          orbit = e.pointerId;
          lastX = e.clientX;
          lastY = e.clientY;
          return;
        }
        point(e);
        mouse = e.button === 0;
        right = e.button === 2;
      },
      opts,
    );
    el.addEventListener(
      "pointermove",
      (e) => {
        if (use.getState().screen !== "play") return;
        if (orbit === e.pointerId) {
          scene.orbit(e.clientX - lastX, e.clientY - lastY);
          lastX = e.clientX;
          lastY = e.clientY;
        } else if (e.pointerType !== "touch") point(e);
      },
      opts,
    );
    const release = () => {
      orbit = null;
      mouse = right = false;
    };
    el.addEventListener("lostpointercapture", release, opts);
    el.addEventListener("contextmenu", (e) => e.preventDefault(), opts);
    el.addEventListener(
      "wheel",
      (e) => {
        if (use.getState().screen === "play")
          zoom(use.getState().zoom - Math.sign(e.deltaY) * 0.1);
      },
      opts,
    );
    window.addEventListener(
      "keydown",
      (e) => {
        if (use.getState().screen !== "play") return;
        keys.add(e.code);
        if (e.code === "KeyV") {
          scene.reset();
          zoom(1);
        }
      },
      opts,
    );
    window.addEventListener("keyup", (e) => keys.delete(e.code), opts);
    const unsub = use.subscribe((s, last) => {
      if (s.screen !== last.screen) {
        keys.clear();
        release();
        aiming = false;
        Object.assign(touch, { dx: 0, dy: 0, attack: false, aim: NaN });
      }
    });
    el.addEventListener(
      "webglcontextlost",
      () => {
        if (use.getState().screen === "play") show("pause");
      },
      opts,
    );
    el.addEventListener(
      "webglcontextrestored",
      () => {
        dirty = true;
      },
      opts,
    );
    w.emit = (cue, p) => {
      if (use.getState().effects) motion.cue(cue, p, w);
      const freq = {
        hit: 125,
        hurt: 80,
        step: 70,
        power: 290,
        take: 790,
        die: 170,
        dash: 220,
        swing: 310,
        win: 520,
        growl: 59,
      }[cue];
      tone(
        freq,
        cue === "win" || cue === "die" ? 1 : cue === "growl" ? 0.54 : 0.14,
        cue === "step" ? 0.045 : 0.22,
        cue === "win" || cue === "take" ? freq * 2 : freq * 0.23,
        ((p.x - w.hero.x) * Math.cos(scene.yaw) -
          (p.y - w.hero.y) * Math.sin(scene.yaw)) /
          300,
      );
      if ((cue === "hurt" || cue === "hit") && use.getState().effects)
        scene.shake = 1.8;
    };
    let previous = performance.now(),
      heading = NaN;
    const held = (a: string, b = a) => Number(keys.has(a) || keys.has(b));
    scene.renderer.setAnimationLoop((now) => {
      const { screen, effects, zoom: scale } = use.getState();
      const dt = Math.max(0, Math.min(100, now - previous)) / 1000;
      previous = now;
      if (!dirty && screen !== "play") return;
      if (!el.clientWidth || !el.clientHeight) return;
      if (dirty) {
        scene.resize(el.clientWidth, el.clientHeight);
        dirty = false;
      }
      if (screen === "play") {
        elapsed += dt;
        scene.yaw += (held("KeyX") - held("KeyZ")) * dt * 1.95;
      }
      if (heading !== scene.yaw) {
        heading = scene.yaw;
        document.documentElement.style.setProperty(
          "--heading",
          heading + "rad",
        );
      }
      scene.follow(w, dt, scale);
      const x =
          touch.dx + held("KeyD", "ArrowRight") - held("KeyA", "ArrowLeft"),
        y = touch.dy + held("KeyS", "ArrowDown") - held("KeyW", "ArrowUp"),
        c = Math.cos(scene.yaw),
        s = Math.sin(scene.yaw);
      const aim = Number.isFinite(touch.aim)
        ? touch.aim - scene.yaw
        : aiming
          ? scene.aim(w, pointer)
          : w.facing;
      while (elapsed >= step && screen === "play") {
        w.tick({
          dx: x * c + y * s,
          dy: y * c - x * s,
          aim,
          run: !!held("ShiftLeft", "ShiftRight"),
          attack: mouse || touch.attack,
          guard: right,
        });
        elapsed -= step;
      }
      const boss = w.enemies.find((e) => e.species >= 10);
      if (boss && screen === "play") {
        const k = Math.floor(w.time * (boss.phase ? 4 : 2));
        if (k !== beat) {
          beat = k;
          const base = [55, 65.41, 73.42, 49, 82.41][boss.species - 10];
          tone(
            base * [1, 1.5, 2, 1.19, 1.5, 1.12, 1.33, 1][k % 8],
            0.85,
            0.12,
            base,
          );
          if (k % 4 === 0) tone(base * 3, 1.7, 0.05, base * 3);
        }
      }
      motion.begin(w, screen === "play" ? dt : 0);
      scene.render(w, effects);
      if (screen !== "play") return;
      if (!w.hp && (!effects || motion.fall >= 1)) show("dead");
      else if (w.won) show("won");
      if (++frame % 4 === 0) refresh();
    });
    return () => {
      scene.renderer.setAnimationLoop(null);
      events.abort();
      resize.disconnect();
      unsub();
      w.emit = () => {};
      document.documentElement.style.removeProperty("--heading");
      scene.destroy();
    };
  }, [w]);
  const en = use.getState().english;
  return (
    <div id="game" className="absolute inset-0">
      <canvas
        ref={canvas}
        className="block h-full w-full"
        aria-label="AFTERLIGHT 3D"
      />
      <div className="scene-labels" ref={overlay} />
      {failed && (
        <div className="veil">
          <section className="panel">
            <p>
              {en
                ? "Enable WebGL 2 and hardware acceleration in your browser to play."
                : "Для гри потрібні WebGL 2 й апаратне прискорення у браузері."}
            </p>
            <button
              onClick={() => use.setState({ screen: "menu", world: null })}
            >
              {en ? "Main menu" : "Головне меню"}
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
