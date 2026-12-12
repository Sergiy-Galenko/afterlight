import { Server } from "node:http";
import { attach } from "../server/rooms.ts";
import tailwind from "@tailwindcss/vite";
import { defineConfig, loadEnv } from "vite";
export default defineConfig(({ mode }) => {
  const clientId = loadEnv(mode, process.cwd()).VITE_GOOGLE_CLIENT_ID;
  return {
    plugins: [
      tailwind(),
      {
        name: "afterlight-rooms",
        configureServer(server) {
          if (server.httpServer instanceof Server)
            attach(server.httpServer, undefined, clientId);
        },
        configurePreviewServer(server) {
          if (server.httpServer instanceof Server)
            attach(
              server.httpServer,
              process.env.AL_TEST ? ":memory:" : undefined,
              clientId,
            );
        },
      },
    ],
    build: {
      chunkSizeWarningLimit: 1600,
      rolldownOptions: {
        onwarn(warning, warn) {
          if (
            warning.code === "MODULE_LEVEL_DIRECTIVE" &&
            warning.message.includes("use client") &&
            warning.message.includes("framer-motion")
          )
            return;
          warn(warning);
        },
      },
    },
  };
});
