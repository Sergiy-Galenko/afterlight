import "reflect-metadata";
import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { ServeStaticModule } from "@nestjs/serve-static";
import { resolve } from "node:path";
import { access } from "node:fs/promises";
import { attach } from "./rooms.ts";

const rootPath = resolve(import.meta.dirname, "../web/dist");
await access(resolve(rootPath, "index.html"));
class AfterlightServer {}
Module({ imports: [ServeStaticModule.forRoot({ rootPath })] })(
  AfterlightServer,
);
const app = await NestFactory.create(AfterlightServer);
const io = attach(
  app.getHttpServer(),
  process.env.AL_TEST === "1" ? ":memory:" : process.env.AL_DB,
  process.env.VITE_GOOGLE_CLIENT_ID,
);
const stop = async () => {
  io.disconnectSockets();
  await app.close();
};
process.once("SIGINT", stop);
process.once("SIGTERM", stop);
await app.listen(
  Number(process.env.PORT || 3000),
  process.env.HOST || "127.0.0.1",
);
