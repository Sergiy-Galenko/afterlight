import { create } from "zustand";
import { Campaign as World } from "@afterlight/core";
export type Screen =
  | "atlas"
  | "online"
  | "menu"
  | "play"
  | "pause"
  | "controls"
  | "options"
  | "dead"
  | "won"
  | "quit";
export const use = create(() => ({
  screen: (new URLSearchParams(location.search).has("room")
    ? "online"
    : "menu") as Screen,
  world: null as World | null,
  contrast: localStorage.alContrast === "yes",
  size: Number(localStorage.alSize || 1),
  keys: JSON.parse(localStorage.alKeys || "{}") as Record<string, string>,
  version: 0,
  tab: 0,
  zoom: Number(localStorage.zoom || 1),
  failed: false,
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
export const bindable = [
  "KeyE",
  "KeyF",
  "KeyH",
  "KeyR",
  "KeyQ",
  "KeyI",
  "KeyC",
  "KeyB",
  "KeyM",
  "KeyP",
  "KeyJ",
  "KeyT",
];
export function remap(code: string) {
  const k = use.getState().keys;
  return bindable.find((key) => (k[key] ?? key) === code) ?? code;
}
export function bind(key: string, code: string) {
  const keys = { ...use.getState().keys };
  const other = remap(code);
  keys[other] = keys[key] ?? key;
  keys[key] = code;
  use.setState({ keys });
  localStorage.alKeys = JSON.stringify(keys);
}
export function action(code: string) {
  const { world: w, screen: s } = use.getState();
  if (
    s === "atlas" &&
    ["Escape", "KeyI", "KeyB", "KeyC", "KeyM", "KeyJ", "KeyP", "KeyT"].includes(
      code,
    )
  ) {
    show("play");
    return;
  }
  if (s === "play" && code === "Escape" && w && w.build >= 0) {
    w.build = -1;
    refresh();
    return;
  }
  if (code === "Escape") {
    show(
      s === "play" ? "pause" : s === "pause" ? "play" : w ? "pause" : "menu",
    );
    return;
  }
  if (!w || s !== "play") return;
  const tab = ["KeyI", "KeyC", "KeyB", "KeyM", "KeyP", "KeyJ", "KeyT"].indexOf(
    code,
  );
  if (tab >= 0) {
    atlas(tab);
    return;
  }
  if (/^Digit[1-9]$/.test(code)) {
    w.consume(w.bar[+code.slice(-1) - 1]);
    refresh();
    return;
  }
  switch (code) {
    case "KeyQ":
      w.cast();
      break;
    case "KeyE":
      if (
        w.build < 0 &&
        !w.near &&
        !w.ready &&
        !w.document &&
        !w.node &&
        !w.structure &&
        ((w.ruin >= 0 && !w.current.explored.includes(w.ruin)) ||
          (w.survivor &&
            Math.hypot(w.hero.x - w.survivor.x, w.hero.y - w.survivor.y) < 60))
      ) {
        atlas(5);
        break;
      }
      if (
        w.build < 0 &&
        !w.near &&
        !w.ready &&
        !w.node &&
        !w.document &&
        w.structure &&
        [4, 9, 10, 11, 12, 13, 14, 15, 17].includes(w.structure.id)
      )
        atlas(w.structure.id === 4 ? 2 : 1);
      else if (
        w.build < 0 &&
        !w.near &&
        !w.ready &&
        !w.node &&
        !w.document &&
        !w.structure &&
        w.site
      )
        atlas(6);
      else w.interact();
      break;
    case "KeyF":
      w.light = !w.light && w.charge > 0;
      break;
    case "KeyH":
      w.use("med");
      break;
    case "KeyR":
      w.use("cell");
      break;
    case "Space":
      w.dodge();
      break;
  }
  refresh();
}
export function atlas(tab: number) {
  use.setState({ tab, screen: "atlas" });
}
export function save(w: World) {
  try {
    localStorage.setItem("al.run.2", w.save());
    if (use.getState().failed) use.setState({ failed: false });
    return true;
  } catch {
    use.setState({ failed: true });
    return false;
  }
}
export function resume() {
  try {
    const world = World.load(localStorage.getItem("al.run.2") || "");
    use.setState({
      world,
      screen: world.won ? "won" : world.hp ? "play" : "dead",
    });
  } catch {
    use.setState({ failed: true });
  }
}
export function zoom(value: number) {
  const z = Math.min(1.8, Math.max(0.65, value));
  localStorage.zoom = z;
  use.setState({ zoom: z });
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
