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
import { items, World } from "@afterlight/core";
import { action, show, tone, touch, use, refresh } from "./state";
import "@fontsource/teko/700.css";
import "@fontsource/roboto-condensed/latin-600.css";
import "@fontsource/roboto-condensed/cyrillic-600.css";
import "./style.css";
const Game = lazy(() => import("./Game"));
const icons = [Sword, Plus, BatteryCharging, Zap];
function start() {
  use.setState({ world: new World(), screen: "play" });
}
function home() {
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
          SURVIVAL RPG
          <i />
        </div>
        <nav>
          <Button primary onClick={start}>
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
      <footer>
        <span>
          <b />
          {en ? "Offline mode" : "Локальний режим"}
        </span>
        <span>V0.1.0 &nbsp; // &nbsp; ALPHA</span>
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
  return (
    <div className="hud absolute inset-0 pointer-events-none">
      <div className="stats">
        {(
          [
            [Heart, w.hp, "#ff795a"],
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
        {w.wave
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
      {(near || w.ready) && (
        <button className="prompt" onClick={() => action("KeyE")}>
          [E]{" "}
          {near
            ? en
              ? "Pick up"
              : "Підібрати"
            : en
              ? "Activate"
              : "Увімкнути"}
        </button>
      )}
      <div className="bar">
        <button onClick={() => action("KeyF")} className={w.light ? "on" : ""}>
          <small>F</small>
          <Flashlight />
        </button>
        {items.slice(1, 3).map((k, i) => {
          const Icon = icons[i + 1];
          return (
            <button
              key={k}
              disabled={!w.bag[k] || (i ? w.charge : w.hp) >= 100}
              onClick={() => action("Digit" + (i + 2))}
            >
              <small>{i + 2}</small>
              <Icon />
              {w.bag[k]}
            </button>
          );
        })}
        <button
          aria-label={en ? "Inventory" : "Інвентар"}
          onClick={() => show("bag")}
        >
          <small>I</small>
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
    menu: "",
    play: "",
    options: en ? "Settings" : "Налаштування",
    controls: en ? "Controls" : "Керування",
    pause: en ? "Paused" : "Пауза",
    bag: en ? "Inventory" : "Інвентар",
    dead: en ? "Signal lost" : "Сигнал втрачено",
    won: en ? "Signal restored" : "Сигнал відновлено",
    quit: en ? "End this run?" : "Завершити вилазку?",
  };
  const back = () => action("Escape");
  const names = en
    ? ["Blade · equipped", "Medkit · +45 HP", "Battery · +65%", "Beacon fuse"]
    : [
        "Клинок · у руках",
        "Аптечка · +45 HP",
        "Батарея · +65%",
        "Запобіжник маяка",
      ];
  const controls = en
    ? [
        "Move / run",
        "Aim / strike / block",
        "Dodge",
        "Pick up / activate",
        "Flashlight",
        "Inventory / medkit / battery",
        "Pause",
      ]
    : [
        "Рух / біг",
        "Приціл / удар / блок",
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
              "Space",
              "E",
              "F",
              "I / 2 / 3",
              "Esc",
            ].map((key, i) => (
              <div className="row" key={key}>
                {controls[i]}
                <strong>{key}</strong>
              </div>
            ))}
            <p>
              {en
                ? "Follow the gold arrow. Light repels shadows but draws hunters. On touchscreens, steer to aim and hold the sword to attack."
                : "Рухайтеся за золотою стрілкою. Світло відлякує тіней, але приваблює мисливців. На сенсорному екрані цільтеся джойстиком і тримайте кнопку меча для атаки."}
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
              {en ? "Rain & camera shake" : "Дощ і тремтіння камери"}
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
                ? "Progress will be lost."
                : "Прогрес цієї вилазки буде втрачено."}
            </p>
            <Button onClick={home}>
              <LogOut />
              {en ? "Leave" : "Вийти"}
            </Button>
          </>
        )}
        {s === "bag" &&
          w &&
          items.map((k, i) => {
            const Icon = icons[i];
            return (
              <div key={k} className="row">
                <Icon />
                {names[i]} × {w.bag[k]}
                {(i === 1 || i === 2) && (
                  <button
                    disabled={!w.bag[k] || (i === 1 ? w.hp : w.charge) >= 100}
                    onClick={() => {
                      w.use(k);
                      refresh();
                    }}
                  >
                    {en ? "Use" : "Використати"}
                  </button>
                )}
              </div>
            );
          })}
        {s === "dead" && w && (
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
  const { screen, world, english } = use();
  useEffect(() => {
    document.documentElement.lang = english ? "en" : "uk";
  }, [english]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!e.repeat && !["dead", "won"].includes(use.getState().screen)) {
        if (e.code === "Space" && use.getState().screen === "play")
          e.preventDefault();
        action(e.code);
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
            <div className="veil">{english ? "Loading…" : "Завантаження…"}</div>
          }
        >
          <Game world={world} />
          {screen === "play" && <Hud w={world} />}
        </Suspense>
      ) : (
        <Menu />
      )}
      {screen !== "menu" && screen !== "play" && <Panel />}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
