import { lazy, Suspense, useState } from "react";
const Cellar = lazy(() => import("./Cellar"));
import {
  Backpack,
  Map,
  BookOpen,
  UserRound,
  Hammer,
  Anvil,
  Store,
  X,
  Apple,
  Droplets,
  Battery,
  HeartPulse,
  Brain,
  CloudSnow,
  Radiation,
  Footprints,
  Box,
  Shirt,
  Leaf,
  Gem,
} from "lucide-react";
import {
  type Campaign,
  type Stock,
  roles,
  perks,
  pets,
  rides,
  recipes,
  names,
  buildings,
  slots,
  slot,
  bonus,
  tier,
  rarity,
  events,
  creatures,
  factions,
  endings,
  zones,
  colors,
  obstacles,
  archive,
  beacon,
  trader,
  mapCell,
  label,
  itemName,
  distance,
} from "@afterlight/core";
import { use, show, atlas, refresh, save, zoom } from "./state";
import "./atlas.css";
const tabs = [
  "Рюкзак|Pack",
  "Крафт|Craft",
  "База|Base",
  "Карта|Map",
  "Герой|Hero",
  "Журнал|Journal",
  "Торгівля|Trade",
];
const icons = [Backpack, Anvil, Hammer, Map, UserRound, BookOpen, Store];
const notes = [
  "О 04:11 зникло сонце. Маяк ще передає наші голоси.|At 04:11 the sun vanished. The beacon still transmits our voices.",
  "Коріння дерев росте до підземних кабелів.|Roots grow toward the buried cables.",
  "У тунелях ми почули власне завтра.|In the tunnels we heard our tomorrow.",
  "Пацієнти пам’ятають світанки, яких не було.|Patients remember dawns that never happened.",
  "Реактор живиться світлом іншого світу.|The reactor feeds on light from another world.",
  "Евакуацію скасовано. Наказ підписано через рік.|Evacuation cancelled. The order was signed a year from now.",
  "Пустка світиться в ритмі пульсу оператора.|The waste pulses with the operator’s heartbeat.",
  "У кризі замерзли уламки другого неба.|Shards of a second sky lie frozen in the ice.",
  "Project AFTERLIGHT відкрив розлом. Ми забрали їхнє сонце.|Project AFTERLIGHT opened a rift. We took their sun.",
  "П’ять ключів. Два світи. Один вибір.|Five keys. Two worlds. One choice.",
];
const outcomes = [
  "Сонце повертається. Уперше за роки чути птахів.|The sun returns. Birds sing for the first time in years.",
  "Міста живуть під куполами у вічній ночі.|Cities live under domes in eternal night.",
  "Ти керуєш розломом. Обидва світи чекають наказу.|You control the rift. Both worlds await your orders.",
  "Твій голос назавжди лишається в маяку. Розлом згасає.|Your voice remains in the beacon forever. The rift closes.",
  "На новій землі сходять два сонця.|Two suns rise over a new earth.",
];
const vitalNames = [
  "Ситість|Food",
  "Вода|Water",
  "Енергія|Energy",
  "Витривалість|Stamina",
  "Холод|Cold",
  "Радіація|Radiation",
  "Страх|Fear",
];
const vitals = [
  Apple,
  Droplets,
  Battery,
  Footprints,
  CloudSnow,
  Radiation,
  Brain,
];
const entry = (stock: Stock) =>
  Object.keys(stock)
    .map(Number)
    .filter((i) => stock[i] > 0);
const symbol = (i: number) =>
  i >= 25
    ? Shirt
    : i === 2
      ? Gem
      : i === 4
        ? Droplets
        : i === 3
          ? Apple
          : i === 6
            ? Leaf
            : i === -1
              ? HeartPulse
              : Box;
function Chart({ w, mini = false }: { w: Campaign; mini?: boolean }) {
  const r = w.current;
  const visible = (p: { x: number; y: number }) =>
    r.fog.includes(mapCell(p)) ||
    w.radar > w.time ||
    distance(w.hero, p) < (w.pet === 2 ? 350 : w.radius);
  return (
    <svg
      className={mini ? "radar" : "chart"}
      viewBox={
        mini
          ? [w.hero.x - 255, w.hero.y - 255, 510, 510].join(" ")
          : "0 0 1600 1200"
      }
      onClick={(e) => {
        if (mini) {
          atlas(3);
          return;
        }
        const m = e.currentTarget.getScreenCTM();
        if (!m) return;
        const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(
          m.inverse(),
        );
        r.marker = { x, y };
        refresh();
      }}
    >
      <rect width="1600" height="1200" fill={colors[w.zone]} />
      <path stroke="#63737c" strokeWidth="60" d="M800 0V1200M0 630H1600" />
      {obstacles.map((o, i) => (
        <rect
          key={i}
          x={o.x - o.w}
          y={o.y - o.h}
          width={o.w * 2}
          height={o.h * 2}
          fill="#122027"
        />
      ))}
      {Array.from({ length: 192 }, (_, i) => (
        <rect
          key={i}
          x={(i % 16) * 100}
          y={Math.floor(i / 16) * 100}
          width="100"
          height="100"
          stroke="#99ccee16"
          fill={r.fog.includes(i) ? "transparent" : "#031122ad"}
        />
      ))}
      {w.enemies.filter(visible).map((p, i) => (
        <circle
          key={i}
          cx={p.x}
          cy={p.y}
          r={p.species >= 10 ? 27 : 10}
          fill="#ff6452"
        />
      ))}
      {r.nodes
        .filter((p) => p.until <= w.time && visible(p))
        .map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="6" fill="#97dfaf" />
        ))}
      {r.base.map((p, i) => (
        <rect
          key={i}
          x={p.x - 13}
          y={p.y - 13}
          width="26"
          height="26"
          fill="#dbebff"
        />
      ))}
      {w.loot
        .filter((l) => l.kind === "fuse")
        .map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="19" fill="#ffc455" />
        ))}
      {[beacon, trader, ...(!r.record ? [archive] : [])].map((p, i) => (
        <text key={i} x={p.x} y={p.y} fill="#feeaba" fontSize={mini ? 33 : 48}>
          {["A", "CR", "X-17"][i]}
        </text>
      ))}
      {r.marker && (
        <circle
          cx={r.marker.x}
          cy={r.marker.y}
          r="26"
          fill="none"
          stroke="#fbc249"
          strokeWidth="9"
        />
      )}
      <circle
        cx={w.hero.x}
        cy={w.hero.y}
        r="19"
        fill="#59ffff"
        stroke="#071920"
        strokeWidth="6"
      />
    </svg>
  );
}
export function Field({ w }: { w: Campaign }) {
  const { english: en, failed } = use(),
    t = (s: string) => label(s, en);
  return (
    <>
      <div className="field">
        <Chart w={w} mini />
        <span>
          {t(zones[w.zone])} {w.chunk || ""}
        </span>
      </div>
      <div className="vitals">
        {Object.values(w.vitals).map((n, i) => {
          const Icon = vitals[i];
          return (
            (i < 4 || n > 0) && (
              <span
                key={i}
                title={t(vitalNames[i])}
                className={(i < 4 ? n < 25 : n > 65) ? "warn" : ""}
              >
                <Icon />
                {Math.ceil(n)}
              </span>
            )
          );
        })}
      </div>
      <div className="shortcuts">
        {icons.map((Icon, i) => (
          <button key={i} title={t(tabs[i])} onClick={() => atlas(i)}>
            <Icon />
            <small>
              {(
                use.getState().keys["Key" + "ICBMPJT"[i]] ?? "ICBMPJT"[i]
              ).slice(-1)}
            </small>
          </button>
        ))}
        {w.level >= 2 && (
          <button
            title={t("Імпульс|Pulse")}
            disabled={w.charge < 15 || w.time < w.pulse}
            onClick={() => w.cast()}
          >
            Q
          </button>
        )}
      </div>
      <div className="notice">
        {failed ? (
          t("Збереження недоступне|Save unavailable")
        ) : w.build >= 0 ? (
          <button
            onClick={() => {
              w.build = -1;
              refresh();
            }}
          >
            {t(buildings[w.build])} · {t("Скасувати|Cancel")}
          </button>
        ) : w.expires > w.time ? (
          t(w.message)
        ) : w.event >= 0 ? (
          events[w.event] + " · " + Math.ceil(w.eventEnd - w.time)
        ) : w.queue.length ? (
          itemName(w.queue[0].id, en) +
          " · " +
          Math.ceil(w.queue[0].due - w.time)
        ) : w.time < 7 ? (
          t(
            matchMedia("(pointer: coarse)").matches
              ? "Проведіть пальцем по сцені, щоб повернути камеру|Swipe the scene to rotate the camera"
              : "Z / X Поворот   •   V Скинути камеру|Z / X Rotate   •   V Reset camera",
          )
        ) : w.time < 14 ? (
          t(
            "I Рюкзак   •   C Крафт   •   M Карта   •   P Герой|I Pack   •   C Craft   •   M Map   •   P Hero",
          )
        ) : (
          ""
        )}
      </div>
      <div className="quick">
        {w.bar.map((i, j) => {
          const Icon = symbol(i);
          return (
            <button
              key={j}
              title={itemName(i, en)}
              disabled={!w.stock[i]}
              onClick={() => {
                w.consume(i);
                refresh();
              }}
            >
              <small>{j + 1}</small>
              <Icon />
              {w.stock[i] || 0}
            </button>
          );
        })}
      </div>
    </>
  );
}
export function Atlas({ w }: { w: Campaign }) {
  const { tab, english: en } = use(),
    t = (s: string) => label(s, en),
    item = (i: number) => itemName(i, en);
  const [q, query] = useState(""),
    [selected, select] = useState(0),
    [sort, sorted] = useState(false),
    [group, filter] = useState(0);
  const r = w.current,
    b = w.structure;
  const owned = entry(w.stock),
    list = [...new Set([...w.order, ...owned])].filter(
      (i) =>
        w.stock[i] &&
        item(i).toLowerCase().includes(q.toLowerCase()) &&
        (!group || (group === 1 ? i < 25 : i >= 25)),
    );
  if (sort) list.sort((a, b) => item(a).localeCompare(item(b)));
  const cost = (s: Stock) =>
    entry(s)
      .map((i) => item(i) + " " + (w.stock[i] || 0) + "/" + s[i])
      .join(" · ");
  const close = () => {
    save(w);
    show("play");
  };
  const trade = (i: number) => w.trade(i, true);
  const [path, explore] = useState(-1);
  if (path >= 0)
    return (
      <Suspense fallback={<div className="veil">…</div>}>
        <Cellar w={w} path={path} back={() => explore(-1)} />
      </Suspense>
    );
  const nearby = w.site;
  const id = selected;
  return (
    <div className="veil">
      <section className="atlas" onClick={() => refresh()}>
        <header>
          <b>
            {w.name} · {t(w.title)} <i> / LV {w.level}</i>
          </b>
          <span>
            {w.credits} CR · {w.stock[2] || 0} ♦
          </span>
          <button aria-label={t("Закрити|Close")} onClick={close}>
            <X />
          </button>
        </header>
        <div className="tabs">
          {tabs.map((s, i) => {
            const Icon = icons[i];
            return (
              <button
                title={t(s)}
                key={i}
                className={i === tab ? "active" : ""}
                onClick={() => {
                  query("");
                  atlas(i);
                }}
              >
                <Icon />
                {t(s)}
              </button>
            );
          })}
        </div>
        <article key={tab}>
          {tab === 0 && (
            <>
              <div className="row">
                <span>
                  {t("Вага|Weight")} {w.weight} / {w.capacity} kg
                </span>
                <button onClick={() => sorted(!sort)}>
                  {sort ? "↕" : "A–Z"}
                </button>
                <input
                  placeholder={t("Пошук|Search")}
                  value={q}
                  onChange={(e) => query(e.target.value)}
                />
                <select value={group} onChange={(e) => filter(+e.target.value)}>
                  {["Усе|All", "Ресурси|Resources", "Спорядження|Gear"].map(
                    (s, i) => (
                      <option value={i} key={s}>
                        {t(s)}
                      </option>
                    ),
                  )}
                </select>
              </div>
              <div className="row">
                <button
                  disabled={!w.bag.med || w.hp >= 100}
                  onClick={() => w.use("med")}
                >
                  {item(-1)} H × {w.bag.med}
                </button>
                <button
                  disabled={!w.bag.cell || w.charge >= 100}
                  onClick={() => w.use("cell")}
                >
                  {item(-2)} R × {w.bag.cell}
                </button>
                <span>
                  {t("Запобіжник|Fuse")} × {w.bag.fuse}
                </span>
              </div>
              <div className="tiles">
                {list.map((i) => {
                  const Icon = symbol(i);
                  return (
                    <button
                      key={i}
                      title={item(i)}
                      className={i === id ? "active" : ""}
                      style={{ color: rarity[tier(i)] }}
                      draggable
                      onDragStart={(e) =>
                        e.dataTransfer.setData("text/plain", String(i))
                      }
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        const a = +e.dataTransfer.getData("text/plain");
                        if (!list.includes(a)) return;
                        const copy = [...new Set([...w.order, ...owned])];
                        const x = copy.indexOf(i),
                          y = copy.indexOf(a);
                        [copy[x], copy[y]] = [copy[y], copy[x]];
                        w.order = copy;
                        sorted(false);
                        refresh();
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        select(i);
                      }}
                      onClick={() => select(i)}
                    >
                      <Icon />
                      {item(i)} × {w.stock[i]}
                    </button>
                  );
                })}
              </div>
              {w.vehicle >= 0 && (
                <div className="row">
                  {t("Багажник|Trunk")}
                  <button
                    disabled={!w.stock[id]}
                    onClick={() => {
                      w.gain(id, -1);
                      w.cargo[id] = (w.cargo[id] || 0) + 1;
                    }}
                  >
                    ↓ {item(id)}
                  </button>
                  {entry(w.cargo).map((i) => (
                    <button
                      key={i}
                      onClick={() => {
                        w.gain(i);
                        w.cargo[i]--;
                      }}
                    >
                      ↑ {item(i)} × {w.cargo[i]}
                    </button>
                  ))}
                </div>
              )}
              {w.stock[id] > 0 && (
                <div className="row">
                  <strong>
                    {item(id)}{" "}
                    {id >= 25
                      ? "+" +
                        bonus(id) +
                        " / " +
                        w.stat(slot(id)) +
                        " • " +
                        (w.wear[id] ?? 100) +
                        "%"
                      : ""}
                  </strong>
                  {(id >= 25 ||
                    [
                      2, 3, 4, 8, 9, 10, 13, 15, 17, 18, 19, 20, 21, 22, 23,
                    ].includes(id)) && (
                    <button onClick={() => w.consume(id)}>
                      {t(id >= 25 ? "Одягти|Equip" : "Вжити|Use")}
                    </button>
                  )}
                  <button onClick={() => w.drop(id, 1)}>
                    {t("Викинути|Drop")}
                  </button>
                  {w.stock[id] > 1 && (
                    <button
                      onClick={() => w.drop(id, Math.floor(w.stock[id] / 2))}
                    >
                      ½
                    </button>
                  )}
                  {w.station(9) && id >= 25 && tier(id) < 6 && (
                    <button
                      disabled={!w.afford({ 2: 3 }) || w.level < tier(id) + 2}
                      onClick={() => {
                        w.gain(2, -3);
                        w.gain(id, -1);
                        w.gain(id + 18);
                      }}
                    >
                      +1 · 3 ♦
                    </button>
                  )}
                  {w.station(15) && id >= 25 && (
                    <button
                      onClick={() => {
                        w.gain(id, -1);
                        w.gain(1, bonus(id));
                      }}
                    >
                      {t("Розібрати|Recycle")}
                    </button>
                  )}
                </div>
              )}
              <p>
                {t(
                  "Натисни слот, щоб призначити вибраний предмет|Click a slot to assign the selected item",
                )}
              </p>
              <div className="tiles">
                {w.bar.map((i, j) => (
                  <button
                    key={j}
                    disabled={!w.stock[id]}
                    onClick={() => {
                      w.bar[j] = id;
                    }}
                  >
                    {j + 1} · {item(i)}
                  </button>
                ))}
              </div>
              <div className="tiles">
                {slots.map((s, i) => (
                  <button
                    key={i}
                    disabled={w.gear[i] < 0}
                    onClick={() => {
                      w.gain(w.gear[i]);
                      w.gear[i] = -1;
                    }}
                  >
                    {t(s)} ·{" "}
                    {w.gear[i] >= 0
                      ? item(w.gear[i]) + " " + w.wear[w.gear[i]] + "%"
                      : "—"}
                  </button>
                ))}
              </div>
            </>
          )}
          {tab === 1 && (
            <>
              <div className="row">
                <input
                  placeholder={t("Пошук рецепта|Search recipes")}
                  value={q}
                  onChange={(e) => query(e.target.value)}
                />
                {t("Черга|Queue")} {w.queue.length}/5
              </div>
              <p>
                {t(
                  "Час іде після закриття меню. Станція має бути в межах 125 м.|Time advances after closing. Stay within 125 m of the station to start crafting.",
                )}
              </p>
              {w.queue.map((j, i) => (
                <strong key={i}>
                  {item(j.id)} · {Math.ceil(j.due - w.time)}s　
                </strong>
              ))}
              {recipes.map(
                (a, i) =>
                  item(a.id).toLowerCase().includes(q.toLowerCase()) && (
                    <div key={i} className="row">
                      <span style={{ color: rarity[tier(a.id)] }}>
                        {item(a.id)}
                        <p>{cost(a.cost)}</p>
                      </span>
                      <span>
                        {a.station >= 0 ? t(buildings[a.station]) : ""}{" "}
                        {tier(a.id) > 0 ? "LV " + (tier(a.id) + 1) : ""}
                      </span>
                      <button
                        disabled={!w.canCraft(i)}
                        onClick={() => w.craft(i)}
                      >
                        {t("Створити|Craft")}
                      </button>
                    </div>
                  ),
              )}
            </>
          )}
          {tab === 2 && (
            <>
              <p>
                {t(
                  "Вибери споруду, наведи на вільне місце та натисни E. Esc скасовує. Генератор споживає 1 брухт на 90 с.|Choose a structure, aim at free space and press E. Esc cancels. A generator needs 1 scrap for 90 s.",
                )}
              </p>
              <div className="row">
                {t("Навантаження|Load")} {w.load}/{w.generation} ·{" "}
                {t(
                  w.powered
                    ? "Є струм|Powered"
                    : w.load > w.generation
                      ? "Перевантаження|Overload"
                      : "Без струму|Offline",
                )}{" "}
                · {t("Темрява|Darkness")} {r.darkness}%
              </div>
              {b && (
                <>
                  <div className="row">
                    {t(buildings[b.id])} · {b.hp} HP · LV {b.level}
                    <button
                      disabled={!w.stock[1]}
                      onClick={() => {
                        w.gain(1, -1);
                        b.level++;
                        b.hp = b.level * 100;
                      }}
                    >
                      +1 LV · 1 {item(1)}
                    </button>
                    <button
                      onClick={() => {
                        r.base.splice(r.base.indexOf(b), 1);
                        for (const i of entry(b.stock)) w.gain(i, b.stock[i]);
                        w.gain(0);
                      }}
                    >
                      {t("Розібрати|Dismantle")}
                    </button>
                  </div>
                  {b.id === 4 && (
                    <div className="tiles">
                      {[...new Set([...owned, ...entry(b.stock)])].map((i) => (
                        <div key={i}>
                          {item(i)}
                          <button
                            disabled={!w.stock[i]}
                            onClick={() => w.transfer(b, i, false)}
                          >
                            ↓ {w.stock[i] || 0}
                          </button>
                          <button
                            disabled={!b.stock[i]}
                            onClick={() => w.transfer(b, i, true)}
                          >
                            ↑ {b.stock[i] || 0}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
              <div className="tiles">
                {buildings.map((s, i) => (
                  <button
                    key={i}
                    disabled={!w.afford(w.cost(i))}
                    onClick={() => {
                      w.build = i;
                      show("play");
                    }}
                  >
                    {t(s)}
                    <p>{cost(w.cost(i))}</p>
                  </button>
                ))}
              </div>
            </>
          )}
          {tab === 3 && (
            <div className="split">
              <div>
                <Chart w={w} />
                <p>
                  {t(
                    "Клік — маркер • CR торговець • X-17 архів • жовті точки — запобіжники|Click to mark • CR trader • X-17 records • gold dots are fuses",
                  )}
                </p>
                {r.marker && (
                  <button onClick={() => delete r.marker}>
                    {t("Стерти маркер|Clear pin")}
                  </button>
                )}
              </div>
              <div>
                <p>
                  {t(
                    "Іди дорогою на схід чи захід у новий сектор або обери район|Take the road east or west to a new sector, or select a district",
                  )}
                </p>
                {zones.map((s, i) => (
                  <button
                    key={i}
                    disabled={w.wave || (i === w.zone && !w.chunk)}
                    className={"zone " + (i === w.zone ? "active" : "")}
                    onClick={() => {
                      w.build = -1;
                      if (w.travel(i)) close();
                    }}
                  >
                    {i + 1}　{t(s)} {w.regions[i]?.record ? "✓" : ""}
                  </button>
                ))}
              </div>
            </div>
          )}
          {tab === 4 && (
            <>
              <div className="row">
                <input
                  value={w.name}
                  maxLength={18}
                  onChange={(e) => {
                    w.name = e.target.value;
                    refresh();
                  }}
                />
                <label>
                  {t("Шарф|Scarf")}
                  <input
                    type="color"
                    value={w.scarf}
                    onChange={(e) => {
                      w.scarf = e.target.value;
                      refresh();
                    }}
                  />
                </label>
                <label>
                  {t("Шкіра|Skin")}
                  <input
                    type="color"
                    value={w.skin}
                    onChange={(e) => {
                      w.skin = e.target.value;
                      refresh();
                    }}
                  />
                </label>
              </div>
              <div className="row">
                <label>
                  {t("Волосся|Hair")}
                  <input
                    type="color"
                    value={w.hair}
                    onChange={(e) => {
                      w.hair = e.target.value;
                      refresh();
                    }}
                  />
                </label>
                <select
                  value={w.style}
                  onChange={(e) => {
                    w.style = +e.target.value;
                    refresh();
                  }}
                >
                  {["Каптур|Hood", "Каре|Bob", "Їжак|Spikes"].map((s, i) => (
                    <option key={i} value={i}>
                      {t(s)}
                    </option>
                  ))}
                </select>
                <select
                  value={w.origin}
                  onChange={(e) => {
                    w.origin = +e.target.value;
                    refresh();
                  }}
                >
                  {[
                    "Виріс у метро|Raised underground",
                    "Втікач з X-17|X-17 fugitive",
                    "Вартовий маяка|Beacon keeper",
                  ].map((s, i) => (
                    <option key={i} value={i}>
                      {t(s)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="tiles">
                {roles.map((s, i) => (
                  <button
                    key={s}
                    className={w.role === i ? "active" : ""}
                    onClick={() => {
                      w.role = i;
                    }}
                  >
                    {t(s)}
                    <p>{t(perks[i])}</p>
                  </button>
                ))}
              </div>
              <div className="row">
                {w.xp} XP · {w.points} {t("очок|points")} · {t("Сила|Power")}{" "}
                {w.power} · {t("Захист|Armor")} {w.protection}
              </div>
              <p>
                {t(
                  "Вклади 3 очки в силу для +5 до удару або в захист для посиленого блоку.|Invest 3 points in power for +5 damage or armor for stronger blocks.",
                )}
              </p>
              <div className="tiles">
                {[
                  "Сила|Power",
                  "Захист|Armor",
                  "Зір|Sight",
                  "Витривалість|Stamina",
                ].map((s, i) => (
                  <button
                    key={s}
                    disabled={!w.points}
                    onClick={() => w.skills[i]++}
                  >
                    {t(s)} · {w.skills[i]} ＋
                  </button>
                ))}
              </div>
              <p>
                {t(
                  "Q • Імпульс світла з 2 рівня, оглушення за 15% заряду|Q • Level 2 light pulse, stun for 15% charge",
                )}
              </p>
              <p>{t("Супутник • 5 CR за зміну|Companion • 5 CR to switch")}</p>
              <div className="tiles">
                {pets.map((s, i) => (
                  <button
                    key={s}
                    className={w.pet === i ? "active" : ""}
                    disabled={w.pet === i || w.credits < 5}
                    onClick={() => {
                      w.credits -= 5;
                      w.pet = i;
                    }}
                  >
                    {t(s)} ·{" "}
                    {t(
                      [
                        "Збір|Gather",
                        "Захист|Armor",
                        "Радар|Radar",
                        "Вага|Pack",
                        "Світло|Light",
                        "Сила|Power",
                      ][i],
                    )}
                  </button>
                ))}
              </div>
              <div className="row">
                {t("Транспорт|Vehicle")}
                <input
                  type="color"
                  value={w.paint}
                  onChange={(e) => {
                    w.paint = e.target.value;
                    refresh();
                  }}
                />{" "}
                · 10 CR · {t("Пальне|Fuel")} {Math.ceil(w.fuel)}
                <button
                  disabled={w.vehicle < 0 || (w.vehicle > 0 && !w.fuel)}
                  onClick={() => {
                    w.riding = !w.riding;
                  }}
                >
                  {t(w.riding ? "Зійти|Dismount" : "Сісти|Ride")}
                </button>
              </div>
              <div className="tiles">
                {rides.map((s, i) => (
                  <button
                    key={s}
                    disabled={w.credits < 10 || i === w.vehicle}
                    className={i === w.vehicle ? "active" : ""}
                    onClick={() => {
                      w.credits -= 10;
                      w.vehicle = i;
                      w.riding = true;
                      w.fuel = 90;
                    }}
                  >
                    {t(s)}
                  </button>
                ))}
              </div>
              <label>
                {t("Масштаб камери|Camera zoom")}
                <input
                  type="range"
                  min=".65"
                  max="1.8"
                  step=".05"
                  value={use.getState().zoom}
                  onChange={(e) => zoom(+e.target.value)}
                />
              </label>
            </>
          )}
          {tab === 5 && (
            <>
              {w.ruin >= 0 && !r.explored.includes(w.ruin) && (
                <>
                  <h2>
                    {t(
                      "У руїнах чути стукіт. Куди підеш?|Knocking in the ruins. Which way?",
                    )}
                  </h2>
                  <button onClick={() => explore(0)}>
                    {t("Підвал • знайти вцілілого|Cellar • find survivor")}
                  </button>
                  <button disabled={!w.stock[2]} onClick={() => explore(1)}>
                    {t("Таємний бункер • 1 ♦|Secret bunker • 1 ♦")}
                  </button>
                </>
              )}
              {w.survivor && distance(w.survivor, w.hero) < 60 && (
                <>
                  <h2>
                    {t(
                      "«Мені нікуди йти. Допоможеш?»|“I have nowhere to go. Can you help?”",
                    )}
                  </h2>
                  <button onClick={() => w.rescue(true)}>
                    {t("Запросити до маяка|Invite to beacon")}
                  </button>
                  <button onClick={() => w.rescue(false)}>
                    {t("Вказати шлях • 15 CR|Give directions • 15 CR")}
                  </button>
                </>
              )}
              <h2>PROJECT AFTERLIGHT · {w.conquered.length}/5</h2>
              <p>
                {t(
                  "Збери три запобіжники у місті та запусти маяк. Шукай архіви X-17. У районах 2, 4, 6, 8 та 10 переможи п’ятьох босів. Повернись в епіцентр для фіналу.|Collect three city fuses and activate the beacon. Seek X-17 records. Defeat bosses in districts 2, 4, 6, 8 and 10. Return to the epicenter for the ending.",
                )}
              </p>
              {zones.map(
                (s, i) =>
                  w.regions[i]?.record && (
                    <div key={s} className="row">
                      <strong>{t(s)}</strong>
                      {t(notes[i])}
                    </div>
                  ),
              )}
              {w.conquered.length === 5 &&
                w.signal &&
                w.zone === 9 &&
                !w.chunk &&
                w.ending < 0 &&
                endings.map((s, i) => (
                  <button
                    key={s}
                    onClick={() => {
                      if (w.finish(i)) {
                        save(w);
                        refresh();
                      }
                    }}
                  >
                    {s}
                  </button>
                ))}
              {w.ending >= 0 && (
                <h2>
                  {endings[w.ending]} · {t(outcomes[w.ending])}
                </h2>
              )}
              <h2>
                {t("Бестіарій|Bestiary")} · {w.kills}
              </h2>
              <div className="tiles">
                {creatures.map((s, i) => (
                  <span key={s}>
                    {w.seen.includes(i) || w.conquered.includes(i) ? s : "???"}{" "}
                    {w.conquered.includes(i) ? "✓" : ""}
                  </span>
                ))}
              </div>
              <h2>
                {t("Відзнаки|Badges")} · {Math.floor(w.time / 60)} min
              </h2>
              <div className="tiles">
                {[
                  w.kills >= 1,
                  w.rescued >= 1,
                  w.signal,
                  w.conquered.length === 5,
                  w.level >= 5,
                ].map((done, i) => (
                  <span key={i} style={{ opacity: done ? 1 : 0.5 }}>
                    {done ? "✓" : "—"}{" "}
                    {t(
                      [
                        "Перший бій|First blood",
                        "Рятівник|Rescuer",
                        "Зв’язківець|Operator",
                        "Підкорювач|Conqueror",
                        "Ветеран|Veteran",
                      ][i],
                    )}
                  </span>
                ))}
              </div>
              <p>
                {t("Збір / Ремесло / Будівництво|Harvest / Craft / Build")} ·{" "}
                {w.profession.join(" / ")}
              </p>
              <h2>
                {t("Стан|Condition")} {w.sick ? t("Хвороба|Sick") : ""}{" "}
                {w.trauma ? t("Травма|Injury") : ""}
              </h2>
              <div className="tiles">
                {Object.values(w.vitals).map((n, i) => (
                  <span key={i}>
                    {t(vitalNames[i])} · {Math.ceil(n)}
                  </span>
                ))}
              </div>
            </>
          )}
          {tab === 6 && (
            <>
              <p>
                {nearby
                  ? t(
                      "«Світло тут дорожче за золото».|“Light is worth more than gold here.”",
                    )
                  : t(
                      "Підійди до торговця CR біля маяка.|Approach the CR trader near the beacon.",
                    )}
              </p>
              <div className="row">
                {factions[w.zone % 5]} · {w.reputation[w.zone % 5]} REP{" "}
                <button
                  disabled={!nearby || !w.stock[2]}
                  onClick={() => {
                    w.gain(2, -1);
                    w.credits += 5;
                    w.reputation[w.zone % 5]++;
                  }}
                >
                  1 ♦ → 5 CR
                </button>
                <button
                  disabled={
                    r.restored ||
                    !nearby ||
                    w.zone === 0 ||
                    !w.afford({ 1: 4, 2: 2 })
                  }
                  onClick={() => {
                    w.pay({ 1: 4, 2: 2 });
                    r.restored = true;
                    w.xp += 50;
                  }}
                >
                  {t(r.restored ? "Відновлено|Restored" : "Відновити|Restore")}{" "}
                  · 4 {item(1)} + 2 ♦
                </button>
              </div>
              <div className="row">
                {t("Контракт • Постачання|Contract • Supply")} {item(w.zone)} ×
                4
                <button
                  disabled={
                    !nearby ||
                    w.time < w.nextContract ||
                    !(w.stock[w.zone] >= 4)
                  }
                  onClick={() => {
                    w.gain(w.zone, -4);
                    w.credits += 30;
                    w.xp += 30;
                    w.nextContract = w.time + 120;
                  }}
                >
                  +30 CR
                </button>
              </div>
              {names.slice(0, 25).map((s, i) => (
                <div className="row" key={s}>
                  {t(s)} × {w.stock[i] || 0}
                  <span>
                    <button
                      disabled={!nearby || w.credits < w.price(i)}
                      onClick={() => trade(i)}
                    >
                      {t("Купити|Buy")} {w.price(i)}
                    </button>
                    <button
                      disabled={!nearby || !w.stock[i]}
                      onClick={() => w.trade(i, false)}
                    >
                      {t("Продати|Sell")} {Math.floor(w.price(i) / 2)}
                    </button>
                  </span>
                </div>
              ))}
              {w.history.map((s, i) => (
                <p key={i}>
                  {s.split(" · ")[0]} · {item(+s.split(" · ")[1])}
                </p>
              ))}
            </>
          )}
        </article>
      </section>
    </div>
  );
}
