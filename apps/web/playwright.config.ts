import { defineConfig, devices } from "@playwright/test";

const port = 4173;
const runsInCi = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./e2e",
  testMatch: "*.e2e.ts",
  fullyParallel: true,
  forbidOnly: runsInCi,
  retries: runsInCi ? 1 : 0,
  reporter: runsInCi ? "github" : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `pnpm exec vite preview --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !runsInCi,
  },
});
