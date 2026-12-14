import { lazy, Suspense, useEffect, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { motion } from "framer-motion";
import {
  Backpack,
  BatteryCharging,
  ChevronRight,
  Flashlight,
  Gamepad2,
  Globe,
  Heart,
  Map as MapIcon,
  Maximize,
  Minimize,
  Pause,
  Play,
  Plus,
  RadioTower,
  Settings2,
  Sword,
  Volume2,
  VolumeX,
  X,
  Zap,
  RotateCcw,
  LogOut,
  Check,
} from "lucide-react";
import {
  items,
  Campaign as World,
  label,
  zones,
  buildings,
  names,
} from "@afterlight/core";
import { Atlas, Field } from "./Atlas";
import {
  bind,
  bindable,
  remap,
  atlas,
  save,
  resume,
  zoom,
  action,
  show,
  tone,
  touch,
  use,
  refresh,
} from "./state";
import "@fontsource/teko/700.css";
import "@fontsource/roboto-condensed/latin-600.css";
import "@fontsource/roboto-condensed/cyrillic-600.css";
import "./style.css";
const Game = lazy(() => import("./Game"));
const icons = [Sword, Plus, BatteryCharging, Zap];
function start() {
  if (
    localStorage.getItem("al.run.2") &&
    !window.confirm(
      use.getState().english
        ? "Replace your current save?"
        : "Замінити поточне збереження?",
    )
  )
    return;
  use.setState({ world: new World(), failed: false, screen: "play" });
}
function home() {
  const w = use.getState().world;
  if (
    w &&
    !save(w) &&
    !window.confirm(
      use.getState().english
        ? "Save failed. Leave without saving?"
        : "Не вдалося зберегти. Вийти без збереження?",
    )
  )
    return;
  use.setState({ world: null, screen: "menu" });
}
function volume(v: number) {
  localStorage.sound = v;
  use.setState({ volume: v });
}
function language() {
  const english = !use.getState().english;
  localStorage.lang = english ? "en" : "uk";
  use.setState({ english });
}
function Button({
  children,
  onClick,
  primary = false,
}: {
  children: ReactNode;
  onClick: () => void;
  primary?: boolean;
}) {
  return (
    <button
      className={"choice " + (primary ? "primary" : "")}
      onClick={onClick}
    >
      {children}
      <ChevronRight className="ml-auto" />
    </button>
  );
}
function Menu() {
  const { english: en, volume: v } = use();
  return (
    <motion.main
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.45 }}
    >
      <div className="embers">
        {Array.from({ length: 48 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 57) % 100) + "%",
              animationDuration: 7 + (i % 9) + "s",
              animationDelay: -(i * 1.39) + "s",
            }}
          />
        ))}
      </div>
      <div className="tools">
        <button onClick={language} aria-label={en ? "Language" : "Мова"}>
          <Globe />
          {en ? "EN" : "UA"}
        </button>
        <button
          aria-label={en ? "Sound" : "Звук"}
          onClick={() => volume(v ? 0 : 0.42)}
        >
          {v ? <Volume2 /> : <VolumeX />}
        </button>
        {document.fullscreenEnabled && (
          <button
            aria-label={en ? "Fullscreen" : "На весь екран"}
            onClick={() =>
              document.fullscreenElement
                ? document.exitFullscreen()
                : document.documentElement.requestFullscreen()
            }
          >
            {document.fullscreenElement ? <Minimize /> : <Maximize />}
          </button>
        )}
      </div>
      <section className="title">
        <svg width="0" height="0" className="absolute">
          <filter id="wear">
            <feTurbulence
              type="fractalNoise"
              baseFrequency=".46"
              numOctaves="3"
              result="noise"
            />
            <feColorMatrix in="noise" type="luminanceToAlpha" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="12" intercept="-7.3" />
            </feComponentTransfer>
            <feComposite in="SourceGraphic" operator="out" />
          </filter>
        </svg>
        <h1>AFTERLIGHT</h1>
        <div className="subtitle">
          <i />
          3D SURVIVAL RPG
          <i />
        </div>
        <nav>
          {localStorage.getItem("al.run.2") && (
            <Button primary onClick={resume}>
              <RotateCcw />
              {en ? "Continue" : "Продовжити"}
            </Button>
          )}
          <Button primary={!localStorage.getItem("al.run.2")} onClick={start}>
            <Play fill="currentColor" />
            {en ? "New game" : "Нова гра"}
          </Button>
          <Button onClick={() => show("controls")}>
            <Gamepad2 />
            {en ? "Controls" : "Керування"}
          </Button>
          <Button onClick={() => show("options")}>
            <Settings2 />
            {en ? "Settings" : "Налаштування"}
          </Button>
        </nav>
      </section>
      {use.getState().failed && (
        <div role="alert" className="notice">
          {en ? "Could not load save" : "Не вдалося відкрити збереження"}
        </div>
      )}
      <footer>
        <span>
          <b />
          {en ? "Single player" : "Одиночна гра"}
        </span>
        <span>V0.2.0 &nbsp; // &nbsp; ALPHA</span>
      </footer>
    </motion.main>
  );
}
function Stick() {
  function drag(e: React.PointerEvent<HTMLDivElement>) {
    const el = e.currentTarget;
    if (!el.hasPointerCapture(e.pointerId)) return;
    const box = el.getBoundingClientRect(),
      x = e.clientX - box.x - box.width / 2,
      y = e.clientY - box.y - box.height / 2;
    const k = Math.max(1, Math.hypot(x, y) / 35);
    touch.dx = x / k;
    touch.dy = y / k;
    touch.aim = Math.atan2(y, x);
    el.style.setProperty(
      "--move",
      "translate(" + x / k + "px," + y / k + "px)",
    );
  }
  return (
    <div
      className="stick"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag(e);
      }}
      onPointerMove={drag}
      onLostPointerCapture={(e) => {
        touch.dx = touch.dy = 0;
        e.currentTarget.style.removeProperty("--move");
      }}
    />
  );
}
function Hud({ w }: { w: World }) {
  const en = use().english;
  const near = w.near;
  const prompt =
    w.build >= 0
      ? w.canBuild
        ? "Розмістити|Place"
        : "Зайнято|Blocked"
      : near
        ? "Підібрати|Pick up"
        : w.ready
          ? "Увімкнути|Activate"
          : w.document
            ? "Архів|Archive"
            : w.node
              ? names[w.node.id]
              : w.structure
                ? buildings[w.structure.id]
                : (w.ruin >= 0 && !w.current.explored.includes(w.ruin)) ||
                    (w.survivor &&
                      Math.hypot(
                        w.hero.x - w.survivor.x,
                        w.hero.y - w.survivor.y,
                      ) < 60)
                  ? "Дослідити|Explore"
                  : w.site
                    ? "Торгівля|Trade"
                    : "";
  return (
    <div className="hud absolute inset-0 pointer-events-none">
      <Field w={w} />
      <div className="stats">
        {(
          [
            [Heart, Math.ceil(w.hp), "#ff795a"],
            [Flashlight, Math.ceil(w.charge), w.light ? "#67ebea" : "#77828a"],
          ] as const
        ).map(([Icon, n, color]) => (
          <div key={String(color)} style={{ color }}>
            <Icon />
            <div className="track">
              <div style={{ width: n + "%" }} />
            </div>
            {n}
          </div>
        ))}
      </div>
      <div className="mission">
        <RadioTower />
        {w.zone || w.signal
          ? label(zones[w.zone], en) + " · " + (w.current.record ? "J" : "X-17")
          : w.wave
            ? (en ? "Shadows left" : "Залишилось тіней") +
              " · " +
              w.enemies.length
            : w.bag.fuse === 3
              ? en
                ? "Activate the beacon"
                : "Увімкніть маяк"
              : (en ? "Find fuses" : "Знайдіть запобіжники") +
                " · " +
                w.bag.fuse +
                "/3"}
      </div>
      <div className="tools">
        <button
          aria-label={en ? "Pause" : "Пауза"}
          onClick={() => show("pause")}
        >
          <Pause />
        </button>
      </div>
      {prompt && (
        <button className="prompt" onClick={() => action("KeyE")}>
          [{(use.getState().keys.KeyE ?? "KeyE").slice(-1)}] {label(prompt, en)}
        </button>
      )}
      <div className="bar">
        <button onClick={() => action("KeyF")} className={w.light ? "on" : ""}>
          <small>{(use.getState().keys.KeyF ?? "KeyF").slice(-1)}</small>
          <Flashlight />
        </button>
        {items.slice(1, 3).map((k, i) => {
          const Icon = icons[i + 1];
          return (
            <button
              key={k}
              disabled={!w.bag[k] || (i ? w.charge : w.hp) >= 100}
              onClick={() => action(i ? "KeyR" : "KeyH")}
            >
              <small>
                {(
                  use.getState().keys[i ? "KeyR" : "KeyH"] ??
                  (i ? "KeyR" : "KeyH")
                ).slice(-1)}
              </small>
              <Icon />
              {w.bag[k]}
            </button>
          );
        })}
        <button
          aria-label={en ? "Inventory" : "Інвентар"}
          onClick={() => atlas(0)}
        >
          <small>{(use.getState().keys.KeyI ?? "KeyI").slice(-1)}</small>
          <Backpack />
        </button>
      </div>
      <div className="mobile">
        <Stick />
        <button
          aria-label={en ? "Attack" : "Удар"}
          className="attack"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            touch.attack = true;
          }}
          onPointerMove={(e) => {
            if (!touch.attack) return;
            const box = e.currentTarget.getBoundingClientRect(),
              x = e.clientX - box.x - box.width / 2,
              y = e.clientY - box.y - box.height / 2;
            if (Math.hypot(x, y) > 12) touch.aim = Math.atan2(y, x);
          }}
          onLostPointerCapture={() => (touch.attack = false)}
        >
          <Sword />
        </button>
        <button
          aria-label={en ? "Dodge" : "Ухилення"}
          className="dodge"
          disabled={w.dodgeCooldown > 0}
          onClick={() => w.dodge()}
        >
          <Zap />
        </button>
      </div>
    </div>
  );
}
function Panel() {
  const { screen: s, english: en, world: w, effects, volume: v } = use();
  const titles = {
    atlas: "",
    menu: "",
    play: "",
    options: en ? "Settings" : "Налаштування",
    controls: en ? "Controls" : "Керування",
    pause: en ? "Paused" : "Пауза",

    dead: en ? "Signal lost" : "Сигнал втрачено",
    won: en ? "Signal restored" : "Сигнал відновлено",
    quit: en ? "End this run?" : "Завершити вилазку?",
  };
  const back = () => action("Escape");
  const controls = en
    ? [
        "Move / run",
        "Aim / strike / block",
        "Orbit / reset camera",
        "Zoom",
        "Dodge",
        "Pick up / activate",
        "Flashlight",
        "Inventory / medkit / battery",
        "Pause",
      ]
    : [
        "Рух / біг",
        "Приціл / удар / блок",
        "Обертання / скидання камери",
        "Масштаб",
        "Ухилення",
        "Підібрати / увімкнути",
        "Ліхтар",
        "Інвентар / аптечка / батарея",
        "Пауза",
      ];
  return (
    <div className="veil">
      <motion.section
        className="panel"
        initial={{ y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
      >
        <header>
          {titles[s]}
          {s !== "dead" && s !== "won" && (
            <button onClick={back} aria-label={en ? "Back" : "Назад"}>
              <X />
            </button>
          )}
        </header>
        {s === "controls" && (
          <>
            {[
              "WASD / Shift",
              en ? "Mouse / LMB / RMB" : "Миша / ЛКМ / ПКМ",
              "Z, X / V",
              en ? "Wheel / + −" : "Коліщатко / + −",
              "Space",
              "E",
              "F",
              "I / H / R",
              "Esc",
            ].map((key, i) => (
              <div className="row" key={key}>
                {controls[i]}
                <strong>{key}</strong>
              </div>
            ))}
            <details>
              <summary>
                {en ? "Assign action keys" : "Змінити клавіші дій"}
              </summary>
              {bindable.map((key, i) => (
                <label className="row" key={key}>
                  {label(
                    [
                      "Дія|Interact",
                      "Ліхтар|Light",
                      "Лікування|Heal",
                      "Заряд|Charge",
                      "Імпульс|Pulse",
                      "Рюкзак|Pack",
                      "Крафт|Craft",
                      "База|Base",
                      "Карта|Map",
                      "Герой|Hero",
                      "Журнал|Journal",
                      "Торгівля|Trade",
                    ][i],
                    en,
                  )}
                  <select
                    value={use.getState().keys[key] ?? key}
                    onChange={(e) => bind(key, e.target.value)}
                  >
                    {bindable.map((k) => (
                      <option key={k} value={k}>
                        {k.slice(-1)}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </details>
            <p>
              {en
                ? "Drag with the middle mouse button or swipe the scene to rotate and tilt the camera. Follow the gold arrow. Light repels shadows but draws hunters. On touchscreens, steer to aim and hold the sword to attack."
                : "Затисніть коліщатко й тягніть мишею або проведіть пальцем по світу, щоб повернути чи нахилити камеру. Рухайтеся за золотою стрілкою. Світло відлякує тіней, але приваблює мисливців. На сенсорному екрані цільтеся джойстиком і тримайте кнопку меча для атаки."}
            </p>
          </>
        )}
        {s === "options" && (
          <>
            <label className="row">
              {en ? "Volume" : "Гучність"}
              <input
                type="range"
                min="0"
                max="1"
                step=".01"
                value={v}
                onChange={(e) => volume(+e.target.value)}
              />
              {Math.round(v * 100)}%
            </label>
            <label className="row">
              {en ? "HUD size" : "Масштаб HUD"}
              <input
                type="range"
                min=".8"
                max="1.2"
                step=".05"
                value={use.getState().size}
                onChange={(e) => {
                  localStorage.alSize = e.target.value;
                  use.setState({ size: +e.target.value });
                }}
              />
            </label>
            <button
              className="row"
              onClick={() => {
                const contrast = !use.getState().contrast;
                localStorage.alContrast = contrast ? "yes" : "no";
                use.setState({ contrast });
              }}
            >
              {en ? "Blue / yellow palette" : "Синьо-жовта палітра"}
              {use.getState().contrast ? <Check /> : <X />}
            </button>
            <button className="row" onClick={language}>
              {en ? "Language" : "Мова"}
              <strong>{en ? "English" : "Українська"}</strong>
            </button>
            <button
              className="row"
              onClick={() => {
                localStorage.fx = effects ? "off" : "on";
                use.setState({ effects: !effects });
              }}
            >
              {en
                ? "Shadows, weather, particles & camera shake"
                : "Тіні, погода, частинки й тремтіння камери"}
              {effects ? <Check /> : <X />}
            </button>
          </>
        )}
        {s === "pause" && (
          <>
            <Button primary onClick={back}>
              <Play />
              {en ? "Resume" : "Продовжити"}
            </Button>
            <Button onClick={() => show("controls")}>
              <Gamepad2 />
              {titles.controls}
            </Button>
            <Button onClick={() => show("options")}>
              <Settings2 />
              {titles.options}
            </Button>
            <Button onClick={() => show("quit")}>
              <LogOut />
              {en ? "Main menu" : "Головне меню"}
            </Button>
          </>
        )}
        {s === "quit" && (
          <>
            <p>
              {en
                ? "Progress is saved on this device."
                : "Прогрес збережеться на цьому пристрої."}
            </p>
            <Button onClick={home}>
              <LogOut />
              {en ? "Leave" : "Вийти"}
            </Button>
          </>
        )}
        {s === "dead" && w?.ending === 3 && (
          <p>
            {en
              ? "Sacrifice • Your signal holds the rift closed."
              : "Жертва • Твій сигнал стримує розлом."}
          </p>
        )}
        {s === "dead" && w && w.ending !== 3 && (
          <>
            <p>
              {en
                ? "Your pack is intact. Return to the beacon."
                : "Рюкзак уцілів. Поверніться до маяка."}
            </p>
            <Button
              primary
              onClick={() => {
                w.respawn();
                show("play");
              }}
            >
              <RotateCcw />
              {en ? "Respawn" : "Відродитися"}
            </Button>
          </>
        )}
        {s === "won" && w && (
          <>
            <Button
              primary
              onClick={() => {
                w.won = false;
                w.wave = false;
                show("play");
              }}
            >
              <MapIcon />
              {en ? "Explore districts" : "Дослідити райони"}
            </Button>
            <p>
              {en
                ? "“We hear you, Sector 07. Keep the light on.”"
                : "«Сектор 07, ми вас чуємо. Не гасіть світло»."}
            </p>
            <p>
              {en ? "Eliminations" : "Знищено тіней"} · {w.kills}
            </p>
          </>
        )}
        {(s === "dead" || s === "won") && (
          <Button onClick={home}>
            <LogOut />
            {en ? "Main menu" : "Головне меню"}
          </Button>
        )}
      </motion.section>
    </div>
  );
}
function App() {
  const { screen, world, english, contrast, size } = use();
  useEffect(() => {
    document.documentElement.style.setProperty("--hud", String(size));
    document.body.classList.toggle("access", contrast);
  }, [contrast, size]);
  useEffect(() => {
    document.documentElement.lang = english ? "en" : "uk";
  }, [english]);
  useEffect(() => {
    if (!world) return;
    const persist = () => save(world);
    const clock = window.setInterval(persist, 5000);
    window.addEventListener("pagehide", persist);
    return () => {
      clearInterval(clock);
      window.removeEventListener("pagehide", persist);
    };
  }, [world]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLSelectElement) &&
        e.code !== "Escape"
      )
        return;
      if (
        use.getState().screen === "play" &&
        ["Equal", "Minus"].includes(e.code)
      )
        zoom(use.getState().zoom + (e.code === "Equal" ? 0.1 : -0.1));
      if (!e.repeat && !["dead", "won"].includes(use.getState().screen)) {
        if (e.code === "Space" && use.getState().screen === "play")
          e.preventDefault();
        action(remap(e.code));
      }
    };
    const blur = () => {
      if (use.getState().screen === "play") show("pause");
    };
    window.addEventListener("keydown", key);
    window.addEventListener("blur", blur);
    document.addEventListener("fullscreenchange", refresh);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("blur", blur);
      document.removeEventListener("fullscreenchange", refresh);
    };
  }, []);
  return (
    <div
      onClickCapture={(e) => {
        if ((e.target as Element).closest("button")) tone();
      }}
    >
      {world ? (
        <Suspense
          fallback={
            <div className="veil loading">
              {english ? "Loading…" : "Завантаження…"}
            </div>
          }
        >
          <Game world={world} />
          {screen === "play" && <Hud w={world} />}
        </Suspense>
      ) : (
        <Menu />
      )}
      {screen === "atlas" && world ? (
        <Atlas w={world} />
      ) : (
        screen !== "menu" && screen !== "play" && <Panel />
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
