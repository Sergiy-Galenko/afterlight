import { create } from "zustand";
import { World } from "@afterlight/core";
export type Screen =
  | "menu"
  | "play"
  | "pause"
  | "controls"
  | "options"
  | "bag"
  | "dead"
  | "won"
  | "quit";
export const use = create(() => ({
  screen: "menu" as Screen,
  world: null as World | null,
  version: 0,
  english: localStorage.lang === "en",
  volume: Number(localStorage.sound ?? 0.42),
  effects: localStorage.fx !== "off",
}));
export function show(screen: Screen) {
  use.setState({ screen });
}
export function refresh() {
  use.setState((s) => ({ version: s.version + 1 }));
}
export const touch = { dx: 0, dy: 0, attack: false, aim: NaN };
export function action(code: string) {
  const { world: w, screen: s } = use.getState();
  if (code === "Escape" || (s === "bag" && code === "KeyI")) {
    show(
      s === "play"
        ? "pause"
        : s === "bag" || s === "pause"
          ? "play"
          : w
            ? "pause"
            : "menu",
    );
    return;
  }
  if (!w || s !== "play") return;
  switch (code) {
    case "KeyE":
      w.interact();
      break;
    case "KeyF":
      w.light = !w.light && w.charge > 0;
      break;
    case "KeyI":
      show("bag");
      break;
    case "Digit2":
      w.use("med");
      break;
    case "Digit3":
      w.use("cell");
      break;
    case "Space":
      w.dodge();
      break;
  }
  refresh();
}
let audio: AudioContext | undefined;
export function tone(
  freq = 500,
  duration = 0.08,
  gain = 0.12,
  end = freq * 0.5,
  pan = 0,
) {
  if (!use.getState().volume) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
  const o = audio.createOscillator(),
    g = audio.createGain(),
    p = audio.createStereoPanner(),
    t = audio.currentTime;
  p.pan.value = Math.max(-1, Math.min(1, pan));
  o.type = freq < 140 ? "triangle" : "sine";
  o.frequency.value = freq;
  o.frequency.exponentialRampToValueAtTime(end, t + duration);
  g.gain.value = gain * use.getState().volume;
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  o.connect(g).connect(p).connect(audio.destination);
  o.start();
  o.stop(t + duration);
}
