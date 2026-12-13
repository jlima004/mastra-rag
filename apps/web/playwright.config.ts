import { defineConfig } from "@playwright/test";
import { randomBytes } from "node:crypto";

process.env.TEST_PASSWORD ??= randomBytes(32).toString("hex");
process.env.TEST_BEARER ??= randomBytes(32).toString("hex");
const baseURL = "http://127.0.0.1:3214";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  retries: 0,
  use: { baseURL, permissions: ["clipboard-read", "clipboard-write"] },
  webServer: {
    command: "npm start -- --port 3214",
    url: baseURL,
    env: {
      WEB_ACCESS_KEY: process.env.TEST_PASSWORD,
      RAG_SERVER_API_TOKEN: process.env.TEST_BEARER,
      MASTRA_ORIGIN: "http://127.0.0.1:3215",
    },
  },
});
