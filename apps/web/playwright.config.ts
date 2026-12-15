import { defineConfig } from "@playwright/test";
import { randomBytes } from "node:crypto";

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
      WEB_ORIGIN: baseURL,
      SUPABASE_URL: "http://127.0.0.1:3216",
      SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
      RAG_SERVER_API_TOKEN: process.env.TEST_BEARER,
      MASTRA_ORIGIN: "http://127.0.0.1:3215",
    },
  },
});
