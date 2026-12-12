import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  use: { baseURL: "http://127.0.0.1:4187", channel: "chrome" },
  webServer: {
    command: "npm run serve",
    url: "http://127.0.0.1:4187",
    env: { AL_TEST: "1", PORT: "4187", HOST: "127.0.0.1" },
    reuseExistingServer: false,
  },
});
