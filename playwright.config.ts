import { defineConfig } from "@playwright/test";

const browser = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;

export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.ts",
  use: {
    baseURL: "http://127.0.0.1:3102",
    launchOptions: browser ? { executablePath: browser } : undefined,
  },
  workers: 2,
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3102",
    url: "http://127.0.0.1:3102",
    reuseExistingServer: false,
  },
});
