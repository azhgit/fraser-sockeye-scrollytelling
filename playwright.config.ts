import { loadEnvConfig } from "@next/env";
import { defineConfig } from "@playwright/test";

// Read .env.local, so the tests know whether this machine has a Mapbox token. CI has none, and the map tests skip there.
loadEnvConfig(process.cwd());

const PORT = 3100;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    // On a laptop, use the installed Chrome. In CI, use the Chromium that `playwright install` fetches.
    channel: process.env.CI ? undefined : "chrome",
    // A software renderer, so the map draws on a machine with no GPU, such as a CI runner.
    launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
  },
  webServer: {
    // Test the production build, which is what visitors get. CI builds in an earlier step, so it only starts the server.
    command: process.env.CI ? `npx next start -p ${PORT}` : `npm run build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
