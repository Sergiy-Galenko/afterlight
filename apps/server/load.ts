// In-process capacity smoke test. Uses loopback, ephemeral ports and a temporary database.
import { createServer } from "node:http";
import { once } from "node:events";
import { io, type Socket } from "socket.io-client";
import { attach } from "./rooms.ts";
import { setTimeout as wait } from "node:timers/promises";
const http = createServer();
const server = attach(http, ":memory:");
http.listen(0, "127.0.0.1");
await once(http, "listening");
const address = http.address();
if (!address || typeof address === "string") throw Error("Missing port");
const url = "http://127.0.0.1:" + address.port;
const sockets: Socket[] = [];
async function add(i: number) {
  const socket = io(url, {
    extraHeaders: { Origin: url },
    transports: ["websocket"],
    reconnection: false,
  });
  sockets.push(socket);
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(Error("Join timeout")), 8000);
    socket.once("joined", () => {
      clearTimeout(timer);
      resolve();
    });
    socket.once("reject", reject);
    socket.emit("join", {
      name: "sim" + i,
      register: true,
      password: "loopback-only",
      key: "",
      code: "capacity",
      capacity: 100,
      create: !i,
    });
  });
}
try {
  await add(0);
  for (let n = 1; n < 100; n += 4)
    await Promise.all(
      Array.from({ length: Math.min(4, 100 - n) }, (_, i) => add(n + i)),
    );
  const frames = sockets.map(() => 0);
  sockets.forEach((s, i) =>
    s.on("frame", (f) => {
      if (f.heroes.length === 100) frames[i]++;
    }),
  );
  const timer = setInterval(
    () =>
      sockets.forEach((s, i) =>
        s.emit("keys", {
          dx: Math.cos(i),
          dy: Math.sin(i),
          aim: i,
          attack: true,
        }),
      ),
    50,
  );
  await wait(5000);
  clearInterval(timer);
  console.log({
    connected: sockets.filter((s) => s.connected).length,
    minFrames: Math.min(...frames),
    maxFrames: Math.max(...frames),
  });
  if (Math.min(...frames) < 20) throw Error("Frame rate too low");
} finally {
  sockets.forEach((s) => s.disconnect());
  await server.close();
}
