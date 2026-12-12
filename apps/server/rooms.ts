import { OAuth2Client } from "google-auth-library";
import { Server, type Socket } from "socket.io";
import {
  World,
  blocked,
  offset,
  type Point,
  distance,
  angle,
  clear,
  type Input,
  type Enemy,
} from "../../packages/core/world.ts";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { homedir } from "node:os";
import { join } from "node:path";
import type { Server as HttpServer } from "node:http";
const idle = { dx: 0, dy: 0, aim: 0, attack: false, guard: false, run: false };
type Player = {
  name: string;
  avatar: World;
  socket: Socket;
  keys: Input;
  last: number;
  coins: number;
  clan: string;
  friends: Set<string>;
};
type Room = {
  capacity: number;
  code: string;
  privateKey: string;
  pvp: boolean;
  world: World;
  players: Map<string, Player>;
  offers: Map<string, number>;
  camp: Point[];
  auctions: Map<string, { price: number; bidder: string; until: number }>;
};
const valid = (s: unknown): s is string =>
  typeof s === "string" && /^[\p{L}\d_-]{2,20}$/u.test(s);
const hash = (password: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 32, (e, k) => (e ? reject(e) : resolve(k))),
  );
export function attach(
  http: HttpServer,
  file = join(homedir(), ".afterlight-local.sqlite"),
  clientId = "",
) {
  const google = new OAuth2Client(clientId);
  const db = new DatabaseSync(file);
  db.exec(
    "CREATE TABLE IF NOT EXISTS players (name TEXT PRIMARY KEY, salt TEXT, digest BLOB, kills INTEGER DEFAULT 0)",
  );
  db.exec(
    "CREATE TABLE IF NOT EXISTS google_users (sub TEXT PRIMARY KEY, name TEXT UNIQUE)",
  );
  const rooms = new Map<string, Room>(),
    online = new Map<string, Player>();
  const io = new Server(http, {
    maxHttpBufferSize: 16384,
    serveClient: false,
    allowRequest: (req, cb) => {
      let ok = false;
      try {
        ok =
          !!req.headers.origin &&
          new URL(req.headers.origin).host === req.headers.host;
      } catch {
        ok = false;
      }
      cb(null, ok);
    },
  });
  const attempts = new Map<string, number>();
  const throttle = setInterval(() => attempts.clear(), 60000);
  io.on("connection", (s) => {
    let room: Room | undefined,
      p: Player | undefined,
      busy = false,
      count = 0,
      windowAt = Date.now();
    const available = () =>
      [...rooms.values()]
        .filter((r) => !r.privateKey)
        .map((r) => [r.code, r.players.size, r.pvp, r.capacity]);
    s.emit("rooms", available());
    s.use((_, next) => {
      if (Date.now() - windowAt >= 1000) {
        count = 0;
        windowAt = Date.now();
      }
      if (++count > 75) {
        s.disconnect();
        return;
      }
      next();
    });
    s.on("join", async (data) => {
      if (!data || p || busy) return;
      const { name, password, code, key, create, register, pvp, token } = data;
      const reject = (reason: string) => s.emit("reject", reason);
      if (
        !valid(name) ||
        !valid(code) ||
        (!token &&
          (typeof password !== "string" ||
            password.length < 8 ||
            password.length > 128)) ||
        typeof key !== "string" ||
        key.length > 64
      )
        return reject("format");
      const ip = s.handshake.address;
      if ((attempts.get(ip) || 0) >= (file === ":memory:" ? 125 : 25))
        return reject("limit");
      attempts.set(ip, (attempts.get(ip) || 0) + 1);
      busy = true;
      try {
        let subject = "";
        if (token) {
          if (typeof token !== "string" || !clientId) return reject("auth");
          const ticket = await google.verifyIdToken({
            idToken: token,
            audience: clientId,
          });
          subject = ticket.getPayload()?.sub ?? "";
          if (!subject || !s.connected) return reject("auth");
          const user = db
            .prepare("SELECT name FROM google_users WHERE sub=?")
            .get(subject);
          if (register ? !!user : user?.name !== name) return reject("auth");
        }
        const row = db.prepare("SELECT * FROM players WHERE name=?").get(name);
        if (!!row === !!register) return reject("auth");
        const salt = String(row?.salt ?? randomBytes(16).toString("hex"));
        const digest = subject ? randomBytes(32) : await hash(password, salt);
        if (!s.connected) return;
        if (
          !subject &&
          row &&
          !timingSafeEqual(digest, row.digest as Uint8Array)
        )
          return reject("auth");
        if (online.has(name)) return reject("busy");
        let r = rooms.get(code);
        if (
          create
            ? !!r
            : !r ||
              r.privateKey !== key ||
              r.players.size >= r.capacity ||
              r.world.won
        )
          return reject("room");
        if (!row)
          db.prepare("INSERT INTO players(name,salt,digest) VALUES(?,?,?)").run(
            name,
            salt,
            digest,
          );
        if (subject && !row)
          db.prepare("INSERT INTO google_users(sub,name) VALUES(?,?)").run(
            subject,
            name,
          );
        if (!r) {
          r = {
            capacity: [32, 100].includes(+data.capacity) ? +data.capacity : 8,
            code,
            privateKey: key,
            pvp: !!pvp,
            world: new World(),
            players: new Map(),
            offers: new Map(),
            camp: [],
            auctions: new Map(),
          };
          rooms.set(code, r);
        }
        room = r;
        p = {
          name,
          socket: s,
          avatar: new World(),
          keys: idle,
          last: 0,
          coins: 10,
          clan: "",
          friends: new Set(),
        };
        p.avatar.hero.x += (r.players.size % 8) * 13;
        p.avatar.hero.y += Math.floor(r.players.size / 8) * 6;
        r.players.set(name, p);
        online.set(name, p);
        s.join("game:" + code);
        s.emit("joined", { name, code, pvp: r.pvp, capacity: r.capacity });
      } catch {
        if (s.connected) reject("auth");
      } finally {
        busy = false;
      }
    });
    s.on("keys", (v) => {
      if (
        !p ||
        !v ||
        ![v.dx, v.dy, v.aim].every(Number.isFinite) ||
        Math.abs(v.dx) > 1 ||
        Math.abs(v.dy) > 1
      )
        return;
      p.keys = {
        dx: v.dx,
        dy: v.dy,
        aim: v.aim,
        run: !!v.run,
        attack: !!v.attack,
        guard: !!v.guard,
      };
      p.last = Date.now();
    });
    s.on("action", (cmd) => {
      if (!p || !room || room.world.won) return;
      const a = p.avatar,
        w = room.world;
      if (!a.hp) {
        if (cmd === "spawn") a.respawn();
        return;
      }
      if (cmd === "KeyB" && p.coins >= 3 && room.camp.length < 16) {
        const site = offset(a.hero, 54, a.facing);
        if (
          !blocked(site, 15) &&
          room.camp.every((q) => distance(site, q) > 46)
        ) {
          p.coins -= 3;
          room.camp.push(site);
        }
      }
      if (cmd === "Space") a.dodge();
      if (cmd === "KeyF") a.light = !a.light && a.charge > 0;
      if (cmd === "KeyH") a.use("med");
      if (cmd === "KeyR") a.use("cell");
      if (cmd === "KeyE") {
        a.loot = w.loot;
        a.wave = w.wave;
        a.bag.fuse = w.bag.fuse;
        a.interact();
        w.bag.fuse = a.bag.fuse;
        if (a.wave && !w.wave) {
          w.wave = true;
          w.enemies = a.enemies;
        }
      }
    });
    s.on("social", (data) => {
      if (!p || !room || !data) return;
      const { to, mode, text } = data;
      const other = room.players.get(to);
      if (
        mode === "voice" &&
        room.capacity <= 8 &&
        data.signal &&
        typeof data.signal === "object" &&
        other &&
        other !== p
      ) {
        other.socket.emit("voice", { from: p.name, signal: data.signal });
        return;
      }
      if (mode === "friend" && other && other !== p) {
        if (p.friends.has(to)) p.friends.delete(to);
        else p.friends.add(to);
      }
      if (mode === "clan" && (valid(text) || text === "")) p.clan = text;
      if (
        mode === "revive" &&
        p.avatar.hp &&
        other &&
        !other.avatar.hp &&
        distance(p.avatar.hero, other.avatar.hero) < 90 &&
        p.avatar.bag.med
      ) {
        p.avatar.bag.med--;
        other.avatar.hp = 50;
        other.avatar.hurt = 2;
      }
      if (
        mode === "auction" &&
        p.avatar.bag.med &&
        Number.isInteger(data.price) &&
        data.price > 0 &&
        data.price < 100 &&
        !room.auctions.has(p.name)
      ) {
        p.avatar.bag.med--;
        room.auctions.set(p.name, {
          price: data.price - 1,
          bidder: "",
          until: Date.now() + 30000,
        });
      }
      if (mode === "bid" && other && p !== other) {
        const sale = room.auctions.get(to);
        if (
          sale &&
          sale.until > Date.now() &&
          p.coins > sale.price &&
          p.name !== sale.bidder
        ) {
          const prev = room.players.get(sale.bidder);
          if (prev) prev.coins += sale.price;
          sale.price++;
          sale.bidder = p.name;
          p.coins -= sale.price;
        }
      }
      if (
        mode === "list" &&
        !room.offers.has(p.name) &&
        p.avatar.bag.med > 0 &&
        Number.isInteger(data.price) &&
        data.price >= 1 &&
        data.price <= 99
      ) {
        p.avatar.bag.med--;
        room.offers.set(p.name, data.price);
      }
      if (mode === "cancel" && room.offers.delete(p.name)) p.avatar.bag.med++;
      if (mode === "buy" && other && other !== p) {
        const price = room.offers.get(to);
        if (price && p.coins >= price) {
          room.offers.delete(to);
          p.coins -= price;
          other.coins += price;
          p.avatar.bag.med++;
        }
      }
      if (typeof text !== "string" || !text.trim() || text.length > 240) return;
      const message = { name: p.name, text, mode };
      if (mode === "global") {
        for (const other of online.values()) other.socket.emit("chat", message);
      } else if (mode === "room")
        io.to("game:" + room.code).emit("chat", message);
      else if (mode === "private" && other) {
        other.socket.emit("chat", message);
        s.emit("chat", message);
      } else if (mode === "near" || mode === "group")
        for (const target of room.players.values()) {
          if (
            mode === "near"
              ? distance(p.avatar.hero, target.avatar.hero) < 250
              : p.clan && p.clan === target.clan
          )
            target.socket.emit("chat", message);
        }
    });
    s.on("disconnect", () => {
      if (p && room) {
        const sale = room.auctions.get(p.name);
        if (sale) {
          const bidder = room.players.get(sale.bidder);
          if (bidder) bidder.coins += sale.price;
          room.auctions.delete(p.name);
        }
        for (const auction of room.auctions.values())
          if (auction.bidder === p.name) auction.bidder = "";
        room.offers.delete(p.name);
        online.delete(p.name);
        room.players.delete(p.name);
        if (!room.players.size) rooms.delete(room.code);
      }
    });
  });
  const top = db.prepare(
    "SELECT name,kills FROM players ORDER BY kills DESC,name LIMIT 5",
  );
  let board = top.all();
  let frame = 0;
  const clock = setInterval(() => {
    frame++;
    if (frame % 120 === 0 && online.size) board = top.all();
    for (const r of rooms.values()) {
      const players = [...r.players.values()],
        w = r.world;
      for (const [name, sale] of r.auctions)
        if (sale.until <= Date.now()) {
          const seller = r.players.get(name)!,
            buyer = r.players.get(sale.bidder);
          if (buyer) {
            seller.coins += sale.price;
            buyer.avatar.bag.med++;
          } else seller.avatar.bag.med++;
          r.auctions.delete(name);
        }
      const alive = players.filter((p) => p.avatar.hp > 0);
      const targets = new Map<Enemy, Player>();
      if (alive.length)
        for (const e of w.enemies)
          targets.set(
            e,
            alive.reduce((a, b) =>
              distance(e, a.avatar.hero) < distance(e, b.avatar.hero) ? a : b,
            ),
          );
      for (const p of alive) {
        if (w.won) break;
        if (!p.avatar.hp) continue;
        const a = p.avatar,
          keys = Date.now() - p.last < 300 ? p.keys : idle;
        if (frame % 60 === 0 && r.camp.some((q) => distance(q, a.hero) < 80)) {
          a.hp = Math.min(100, a.hp + 2);
          a.charge = Math.min(100, a.charge + 2);
        }
        a.loot = w.loot;
        a.enemies = w.enemies;
        a.wave = w.wave;
        const kills = a.kills,
          canStrike = keys.attack && !keys.guard && a.swing <= 1 / 60;
        a.tick(keys, (e) => targets.get(e) === p);
        if (r.pvp && canStrike)
          for (const q of alive) {
            const b = q.avatar;
            if (
              q !== p &&
              b.hp &&
              b.dash <= 0 &&
              b.hurt <= 0 &&
              distance(a.hero, b.hero) < 77 &&
              Math.cos(angle(a.hero, b.hero) - keys.aim) > 0.13 &&
              clear(a.hero, b.hero)
            ) {
              b.hp = Math.max(0, b.hp - (b.guard ? 4 : 22));
              b.hurt = 0.65;
            }
          }
        if (a.kills > kills) {
          p.coins += 3 * (a.kills - kills);
          db.prepare("UPDATE players SET kills=kills+? WHERE name=?").run(
            a.kills - kills,
            p.name,
          );
        }
        w.enemies = a.enemies;
        w.won = a.won;
      }
      if (frame % (r.capacity > 8 ? 6 : 4)) continue;
      const heroes = players.map(({ name, avatar: a, clan }) => ({
        name,
        clan,
        hero: { x: Math.round(a.hero.x), y: Math.round(a.hero.y) },
        hp: a.hp,
        charge: Math.ceil(a.charge),
        facing: +a.facing.toFixed(2),
        light: a.light,
        swing: +a.swing.toFixed(2),
        walking: a.walking,
        kills: a.kills,
      }));

      for (const p of players) {
        const a = p.avatar;
        p.socket.volatile.emit("frame", {
          board,
          heroes,
          camp: r.camp,
          auctions: [...r.auctions].map(([n, v]) => [
            n,
            v.price,
            v.bidder,
            Math.ceil((v.until - Date.now()) / 1000),
          ]),
          enemies: w.enemies.filter((e) => distance(e, a.hero) < 600),
          wave: w.wave,
          won: w.won,
          loot: w.loot,
          bag: { ...a.bag, fuse: w.bag.fuse },
          coins: p.coins,
          offers: [...r.offers],
          friends: [...p.friends],
          time: a.time,
        });
      }
    }
  }, 1000 / 60);
  const dispose = () => {
    clearInterval(clock);
    clearInterval(throttle);
    io.disconnectSockets();
    db.close();
  };
  http.once("close", dispose);
  return io;
}
