import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/browser",
  timeout: 45000,
  workers: 2,
  use: {
    baseURL: "http://127.0.0.1:4188/training-tracker/",
    launchOptions: {
      ...(process.env.CHROMIUM_PATH
        ? { executablePath: process.env.CHROMIUM_PATH }
        : {}),
      args: ["--no-sandbox"],
    },
  },
  webServer: {
    command: "npx vite preview --host 127.0.0.1 --port 4188",
    url: "http://127.0.0.1:4188/training-tracker/",
    reuseExistingServer: !process.env.CI,
  },
});
