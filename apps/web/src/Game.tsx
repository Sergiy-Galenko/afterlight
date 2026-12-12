import { Motion } from "./motion";
import Phaser from "phaser";
import { useEffect } from "react";
import { angle, pos, step, Campaign as World } from "@afterlight/core";
import { ground, render } from "./art";
import { refresh, show, tone, touch, use } from "./state";
class Sector extends Phaser.Scene {
  constructor(private world: World) {
    super("sector");
  }
  create() {
    const motion = new Motion();
    const w = this.world,
      map = ground(w.zone),
      cam = { ...w.hero };
    let region = w.area,
      terrain = map;
    const texture = this.textures.createCanvas("sector-map", 1, 1)!;
    const view = this.add.image(0, 0, texture).setOrigin(0);
    const keys = this.input.keyboard!.addKeys(
      "W,A,S,D,SHIFT,UP,DOWN,LEFT,RIGHT",
      false,
    ) as Record<string, Phaser.Input.Keyboard.Key>;
    let beat = -1;
    let zoom = use.getState().zoom;
    let elapsed = 0,
      frame = 0,
      mouse = false,
      right = false,
      aim = 0;
    this.input.mouse?.disableContextMenu();
    const point = (p: Phaser.Input.Pointer) => {
      const scale = view.scaleX;
      aim = angle(
        w.hero,
        pos(
          cam.x + (p.x - this.scale.width / 2) / scale,
          cam.y + (p.y - this.scale.height / 2) / scale,
        ),
      );
      touch.aim = NaN;
    };
    this.input.on("pointermove", point);
    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => {
      point(p);
      right = p.rightButtonDown();
      mouse = !right;
    });
    const release = () => {
      mouse = right = false;
    };
    this.input.on("pointerup", release);
    this.input.on("pointerupoutside", release);
    const unsub = use.subscribe((s, last) => {
      if (s.screen !== last.screen) {
        release();
        Object.assign(touch, { dx: 0, dy: 0, attack: false, aim: NaN });
        this.input.keyboard?.resetKeys();
      }
    });
    const dispose = () => {
      unsub();
      w.emit = () => {};
    };
    this.events.once("shutdown", dispose);
    this.events.once("destroy", dispose);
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
        (p.x - w.hero.x) / 300,
      );
      if ((cue === "hurt" || cue === "hit") && use.getState().effects)
        this.cameras.main.shake(95, 0.004);
    };
    this.events.on("update", (_: number, dt: number) => {
      const { screen, effects } = use.getState();
      const { width, height } = this.scale;
      zoom += (use.getState().zoom - zoom) * 0.18;
      if (Math.abs(zoom - use.getState().zoom) < 0.002)
        zoom = use.getState().zoom;
      const scale =
        zoom *
        Math.max(
          1,
          Math.min(3, Math.floor(Math.min(width / 495, height / 292))),
        );
      const sw = Math.ceil(width / scale),
        sh = Math.ceil(height / scale);
      const resize = texture.width !== sw || texture.height !== sh;
      if (resize || view.scaleX !== scale) {
        texture.setSize(sw, sh);
        view.setTexture(texture.key).setScale(scale);
      }
      if (screen !== "play" && !resize) return;
      const held = (a: string, b: string) =>
        Number(keys[a].isDown || keys[b].isDown);
      if (screen === "play") elapsed += Math.min(100, dt) / 1000;
      while (elapsed >= step && screen === "play") {
        w.tick({
          dx: touch.dx + held("D", "RIGHT") - held("A", "LEFT"),
          dy: touch.dy + held("S", "DOWN") - held("W", "UP"),
          aim: Number.isNaN(touch.aim) ? aim : touch.aim,
          run: keys.SHIFT.isDown,
          attack: mouse || touch.attack,
          guard: right,
        });
        elapsed -= step;
      }
      if (region !== w.area) {
        region = w.area;
        terrain = ground(w.zone);
        Object.assign(cam, w.hero);
        this.cameras.main.fadeIn(350);
      }
      cam.x += (w.hero.x - cam.x) * 0.2;
      cam.y += (w.hero.y - cam.y) * 0.2;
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
      motion.begin(w, Math.min(dt, 100) / 1000);
      render(texture.context, w, terrain, cam, effects, motion);
      if (screen !== "play") return;
      if (!w.hp && (!effects || motion.fall >= 1)) show("dead");
      else if (w.won) show("won");
      if (++frame % 5 === 0) refresh();
    });
  }
}
export default function Game({ world }: { world: World }) {
  useEffect(() => {
    const game = new Phaser.Game({
      type: Phaser.CANVAS,
      parent: "game",
      scale: { mode: Phaser.Scale.RESIZE },
      pixelArt: true,
      banner: false,
      scene: new Sector(world),
      audio: { noAudio: true },
      backgroundColor: "#050c15",
    });
    return () => game.destroy(true);
  }, [world]);
  return <div id="game" className="absolute inset-0" />;
}
