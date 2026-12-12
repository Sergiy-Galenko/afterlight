import { useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import {
  Campaign,
  angle,
  pos,
  distance,
  label,
  type Enemy,
  type Loot,
} from "@afterlight/core";
import { actor, ground, render } from "./art";
import { show, use } from "./state";
import { X, Mic, MicOff } from "lucide-react";
type Hero = Pick<
  Campaign,
  | "name"
  | "hero"
  | "hp"
  | "light"
  | "charge"
  | "facing"
  | "swing"
  | "walking"
  | "kills"
> & { clan: string };
type Frame = {
  board: { name: string; kills: number }[];
  camp: { x: number; y: number }[];
  auctions: [string, number, string, number][];
  heroes: Hero[];
  bag: Campaign["bag"];
  enemies: Enemy[];
  wave: boolean;
  won: boolean;
  time: number;
  coins: number;
  offers: [string, number][];
  friends: string[];
  loot: Loot[];
};
type Joined = { capacity: number; name: string; code: string; pvp: boolean };
const invite = new URLSearchParams(location.search).get("room");
const errors: Record<string, string> = {
  auth: "Невірні дані або ім’я зайняте|Credentials invalid or name taken",
  format:
    "Ім’я й кімната 2–20 літер або цифр, пароль 8–128 знаків|Use 2–20 letters or digits for name and room, 8–128 characters for password",
  limit: "Спробуй за хвилину|Try in a minute",
  busy: "Уже в мережі|Already online",
  room: "Перевір код, ключ і режим кімнати|Check room code, key and create/join option",
  offline: "Сервер недоступний|Server unavailable",
};
type Gsi = {
  initialize(config: {
    client_id: string;
    callback: (r: { credential: string }) => void;
  }): void;
  renderButton(el: HTMLElement, options: { theme: string }): void;
};
export default function Online() {
  const [token, identity] = useState("");
  const google = useRef<HTMLDivElement>(null);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const en = use().english,
    t = (s: string) => label(s, en);
  const [socket] = useState(() =>
    io({ autoConnect: false, transports: ["websocket"], reconnection: false }),
  );
  const [joined, join] = useState<Joined>(),
    [rooms, list] = useState<[string, number, boolean, number][]>([]),
    [create, host] = useState(!invite),
    [code, room] = useState(invite || "Sector07"),
    [error, fail] = useState(""),
    [register, signup] = useState(true);
  useEffect(() => {
    socket
      .on("reject", fail)
      .on("rooms", list)
      .on("joined", join)
      .on("connect_error", () => fail("offline"))
      .on("disconnect", () => {
        join(undefined);
        fail("offline");
      });
    socket.connect();
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [socket]);
  useEffect(() => {
    if (!clientId || joined || token) return;
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.onload = () => {
      if (google.current) {
        const api = (
          window as unknown as Window & { google: { accounts: { id: Gsi } } }
        ).google.accounts.id;
        api.initialize({
          client_id: clientId,
          callback: (r) => identity(r.credential),
        });
        api.renderButton(google.current, { theme: "filled_black" });
      }
    };
    document.head.append(script);
    return () => script.remove();
  }, [joined, token, clientId]);
  if (joined) return <Session info={joined} socket={socket} />;
  return (
    <div className="veil">
      <form
        className="panel net"
        onSubmit={(e) => {
          e.preventDefault();
          fail("");
          if (!socket.connected) socket.connect();
          socket.emit("join", {
            ...Object.fromEntries(new FormData(e.currentTarget)),
            create,
            code,
            register,
            token,
          });
        }}
      >
        <header>
          {t("Мережева гра|Online play")}
          <button type="button" onClick={() => show("menu")}>
            <X />
          </button>
        </header>
        <label>
          <input
            type="checkbox"
            checked={register}
            onChange={(e) => signup(e.target.checked)}
          />{" "}
          {t("Новий локальний акаунт|New local account")}
        </label>
        <input
          required
          minLength={2}
          maxLength={20}
          name="name"
          placeholder={t("Ім’я|Name")}
        />
        <div ref={google} />
        {token ? (
          <button type="button" onClick={() => identity("")}>
            Google ✓ · {t("Змінити|Change")}
          </button>
        ) : (
          <input
            required
            minLength={8}
            maxLength={128}
            type="password"
            name="password"
            autoComplete={register ? "new-password" : "current-password"}
            placeholder={t("Пароль • від 8 знаків|Password • min 8 characters")}
          />
        )}
        <label>
          <input
            type="checkbox"
            checked={create}
            onChange={(e) => host(e.target.checked)}
          />{" "}
          {t("Створити кімнату|Create room")}
        </label>
        <input
          required
          value={code}
          onChange={(e) => room(e.target.value)}
          minLength={2}
          maxLength={20}
          placeholder={t("Код кімнати|Room code")}
        />
        <input
          name="key"
          type="password"
          placeholder={t(
            "Ключ приватної кімнати (необов’язково)|Private room key (optional)",
          )}
        />
        {create && (
          <select name="capacity">
            <option value="8">8 · Co-op</option>
            <option value="32">32 · Beta</option>
            <option value="100">100 · Beta</option>
          </select>
        )}
        {create && (
          <label>
            <input type="checkbox" name="pvp" /> PvP
          </label>
        )}
        {rooms.map(([id, n, pvp, capacity]) => (
          <button
            type="button"
            className="row"
            key={id}
            onClick={() => {
              room(id);
              host(false);
            }}
          >
            {id} · {n}/{capacity} · {pvp ? "PvP" : "PvE"}
          </button>
        ))}
        {error && <strong>{t(errors[error])}</strong>}
        <button className="choice primary">{t("Увійти|Enter")}</button>
      </form>
    </div>
  );
}
function Session({ info, socket }: { info: Joined; socket: Socket }) {
  const en = use().english,
    t = (s: string) => label(s, en);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [frame, set] = useState<Frame>(),
    [chat, log] = useState<string[]>([]),
    [mode, channel] = useState("room"),
    [to, target] = useState(""),
    [price, bid] = useState(4);
  const [voice, talk] = useState(false),
    [voiceError, denied] = useState(false);
  const live = useRef<Frame | undefined>(undefined);
  useEffect(() => {
    if (!voice) return;
    let stopped = false,
      mic: MediaStream | undefined;
    const peers = new Map<string, RTCPeerConnection>(),
      audio = new Map<string, HTMLAudioElement>();
    const send = (to: string, signal: unknown) =>
      socket.emit("social", { mode: "voice", to, signal });
    const peer = (name: string) => {
      const pc = new RTCPeerConnection();
      peers.set(name, pc);
      pc.ontrack = (e) => {
        const a = new Audio();
        a.srcObject = e.streams[0];
        audio.set(name, a);
        void a.play().catch(() => denied(true));
      };
      mic!.getTracks().forEach((track) => pc.addTrack(track, mic!));
      pc.onicecandidate = ({ candidate }) => {
        if (!candidate) send(name, pc.localDescription);
      };
      return pc;
    };
    const onSignal = async ({
      from,
      signal,
    }: {
      from: string;
      signal: RTCSessionDescriptionInit & { reply?: boolean };
    }) => {
      if (!mic || !live.current?.heroes.some((h) => h.name === from)) return;
      try {
        if (!signal.type) {
          if (info.name < from && !peers.has(from)) {
            const pc = peer(from);
            await pc.setLocalDescription(await pc.createOffer());
          } else if (info.name > from && !peers.has(from) && !signal.reply)
            send(from, { reply: true });
          return;
        }
        const pc = peers.get(from) ?? peer(from);
        await pc.setRemoteDescription(signal);
        if (signal.type === "offer")
          await pc.setLocalDescription(await pc.createAnswer());
      } catch {
        denied(true);
      }
    };
    navigator.mediaDevices
      ?.getUserMedia({ audio: true })
      .then((stream) => {
        if (stopped) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        mic = stream;
        socket.on("voice", onSignal);
        live.current?.heroes
          .filter((h) => h.name !== info.name)
          .forEach((h) => send(h.name, {}));
      })
      .catch(() => {
        denied(true);
        talk(false);
      });
    const timer = setInterval(() => {
      const a = live.current?.heroes.find((h) => h.name === info.name);
      if (a)
        for (const [name, el] of audio) {
          const b = live.current?.heroes.find((h) => h.name === name);
          el.volume = b ? Math.max(0, 1 - distance(a.hero, b.hero) / 380) : 0;
        }
    }, 300);
    return () => {
      stopped = true;
      clearInterval(timer);
      socket.off("voice", onSignal);
      mic?.getTracks().forEach((t) => t.stop());
      peers.forEach((p) => p.close());
      audio.forEach((a) => a.pause());
    };
  }, [voice, socket, info]);
  useEffect(() => {
    const el = canvas.current!,
      c = el.getContext("2d")!,
      map = ground(),
      w = new Campaign();
    w.current.nodes = [];
    w.current.record = true;
    const keys = new Set<string>();
    let aim = 0,
      attack = false,
      guard = false;
    const receive = (f: Frame) => {
      live.current = f;
      set(f);
    };
    const message = (m: { name: string; text: string; mode: string }) =>
      log((old) => [
        ...old.slice(-12),
        m.name + " · " + m.mode + " › " + m.text,
      ]);
    socket.on("frame", receive);
    socket.on("chat", message);
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      keys.add(e.code);
      if (
        !e.repeat &&
        ["Space", "KeyE", "KeyF", "KeyR", "KeyH", "KeyB"].includes(e.code)
      )
        socket.emit("action", e.code);
      if (e.code === "Enter")
        document.querySelector<HTMLInputElement>("#chat")?.focus();
    };
    const up = (e: KeyboardEvent) => keys.delete(e.code);
    const reset = () => {
      attack = guard = false;
      keys.clear();
    };
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", reset);
    const point = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      aim = angle(
        pos(r.width / 2, r.height / 2),
        pos(e.clientX - r.x, e.clientY - r.y),
      );
    };
    el.onpointermove = point;
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId);
      point(e);
      attack = e.button === 0;
      guard = e.button === 2;
    };
    el.onlostpointercapture = () => {
      attack = guard = false;
    };
    const timer = setInterval(
      () =>
        socket.volatile.emit("keys", {
          dx: +keys.has("KeyD") - +keys.has("KeyA"),
          dy: +keys.has("KeyS") - +keys.has("KeyW"),
          aim,
          attack,
          guard,
          run: keys.has("ShiftLeft"),
        }),
      40,
    );
    let raf = 0;
    const peerSprite = new Campaign();
    peerSprite.scarf = "#42dccd";
    const positions = new Map<string, { x: number; y: number }>();
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const f = live.current,
        me = f?.heroes.find((h) => h.name === info.name);
      if (!me || !f) return;
      const { hero, ...stats } = me;
      Object.assign(w, stats, {
        enemies: f.enemies,
        wave: f.wave,
        loot: f.loot,
        time: f.time,
        bag: f.bag,
      });
      w.hero.x += (hero.x - w.hero.x) * 0.45;
      w.hero.y += (hero.y - w.hero.y) * 0.45;
      w.current.base = f.camp.map((q) => ({
        ...q,
        hp: 100,
        level: 1,
        stock: {},
        id: 0,
        open: false,
        due: 0,
      }));
      render(c, w, map, w.hero, true);
      for (const h of f.heroes)
        if (h.name !== me.name) {
          const point = positions.get(h.name) ?? { ...h.hero };
          point.x += (h.hero.x - point.x) * 0.24;
          point.y += (h.hero.y - point.y) * 0.24;
          positions.set(h.name, point);
          const x = point.x - w.hero.x + el.width / 2,
            y = point.y - w.hero.y + el.height / 2;
          if (x < -40 || y < -40 || x > el.width + 40 || y > el.height + 40)
            continue;
          Object.assign(peerSprite, h, { hero: { x, y }, time: w.time });
          actor(c, peerSprite);
          c.fillStyle = "#fff";
          c.font = "12px sans-serif";
          c.fillText(h.name, x, y - 34);
        }
    };
    draw();
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(timer);
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", reset);
      socket.off("frame", receive);
      socket.off("chat", message);
    };
  }, [socket, info]);
  const me = frame?.heroes.find((h) => h.name === info.name);
  const social = (mode: string, to: string) =>
    socket.emit("social", { mode, to, price });
  return (
    <div className="session">
      <div>
        <canvas
          width={720}
          height={480}
          ref={canvas}
          onContextMenu={(e) => e.preventDefault()}
        />
        <div className="row">
          {info.code} · {info.pvp ? "PvP" : "PvE"} · {info.name} · HP {me?.hp} ·{" "}
          {frame?.coins} CR ·{" "}
          {frame?.won
            ? t("Перемога|Victory")
            : frame?.wave
              ? t("Захист маяка|Defense")
              : frame?.bag.fuse + "/3"}
          <button onClick={() => show("menu")}>{t("Вийти|Leave")}</button>
        </div>
        <details>
          <summary>{t("Запрошення|Invite")}</summary>
          <input
            readOnly
            onFocus={(e) => e.target.select()}
            value={
              location.origin +
              location.pathname +
              "?room=" +
              encodeURIComponent(info.code)
            }
          />
        </details>
        <details>
          <summary>{t("Глобальний рейтинг|Global ranking")}</summary>
          {frame?.board.map((b) => (
            <p key={b.name}>
              {b.name} · {b.kills}
            </p>
          ))}
        </details>
        <p>
          WASD · Shift · Space · E · F {Math.ceil(me?.charge ?? 0)}% · H ×{" "}
          {frame?.bag.med} · R × {frame?.bag.cell} · B {t("Вогнище|Fire")} (3
          CR) × {frame?.camp.length}
        </p>
        {me && !me.hp && (
          <button onClick={() => socket.emit("action", "spawn")}>
            {t("Відродитися|Respawn")}
          </button>
        )}
      </div>
      <aside>
        <div className="row">
          {t("Загін|Squad")} {frame?.heroes.length}/{info.capacity}
          <button
            disabled={!navigator.mediaDevices || info.capacity > 8}
            onClick={() => {
              denied(false);
              talk(!voice);
            }}
          >
            {voice ? <Mic /> : <MicOff />}
          </button>
        </div>
        {voiceError && <p>{t("Аудіо недоступне|Audio unavailable")}</p>}
        {frame?.heroes
          .slice()
          .sort((a, b) => b.kills - a.kills)
          .map((h) => (
            <div className="row" key={h.name}>
              {h.clan} {h.name} · HP {h.hp} · {h.kills}
              {h !== me && (
                <>
                  <button onClick={() => social("friend", h.name)}>
                    {frame.friends.includes(h.name) ? "★" : "☆"}
                  </button>
                  {!h.hp && (
                    <button onClick={() => social("revive", h.name)}>
                      + HP
                    </button>
                  )}
                </>
              )}
            </div>
          ))}
        <div className="row">
          <input
            type="number"
            min="1"
            max="99"
            value={price}
            onChange={(e) => bid(+e.target.value)}
          />
          <button onClick={() => social("list", "")}>
            {t("Продати аптечку|Sell medkit")} · CR
          </button>
        </div>
        <button
          disabled={
            !frame?.bag.med || frame?.auctions.some(([n]) => n === info.name)
          }
          onClick={() => social("auction", "")}
        >
          {t("Аукціон • аптечка|Auction • medkit")} 30s
        </button>
        {frame?.auctions.map(([n, v, b, s]) => (
          <button
            key={n}
            disabled={n === info.name || b === info.name || v >= frame.coins}
            onClick={() => social("bid", n)}
          >
            {t("Ставка|Bid")} · {n} · {v + 1} CR · {s}s
          </button>
        ))}
        {frame?.offers.map(([name, n]) => (
          <button
            key={name}
            onClick={() => social(name === info.name ? "cancel" : "buy", name)}
          >
            {name === info.name ? t("Скасувати|Cancel") : t("Купити|Buy")} ·{" "}
            {name} · {n} CR
          </button>
        ))}
        <div className="messages">
          {chat.map((msg, i) => (
            <p key={i}>{msg}</p>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const input = e.currentTarget.querySelector("input")!;
            socket.emit("social", { mode, to, text: input.value });
            input.value = "";
          }}
        >
          <select value={mode} onChange={(e) => channel(e.target.value)}>
            {["room", "near", "global", "private", "group", "clan"].map(
              (s, i) => (
                <option key={s} value={s}>
                  {t(
                    [
                      "Кімната|Room",
                      "Поруч|Local",
                      "Усі|Global",
                      "Приватне|Private",
                      "Клан|Clan",
                      "Змінити клан|Set clan",
                    ][i],
                  )}
                </option>
              ),
            )}
          </select>
          {mode === "private" && (
            <select value={to} onChange={(e) => target(e.target.value)}>
              <option value="">—</option>
              {frame?.heroes
                .filter((h) => h !== me)
                .map((h) => (
                  <option key={h.name}>{h.name}</option>
                ))}
            </select>
          )}
          <input
            id="chat"
            maxLength={240}
            placeholder={
              mode === "clan"
                ? t("Назва клану|Clan name")
                : t("Повідомлення|Message")
            }
          />
          <button>↵</button>
        </form>
      </aside>
    </div>
  );
}
