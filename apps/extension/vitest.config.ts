import { defineConfig } from "vitest/config";
import { WxtVitest } from "wxt/testing/vitest-plugin";

export default defineConfig({
  plugins: [WxtVitest()],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
    env: {
      WXT_APP_URL: "https://app.test",
      WXT_API_URL: "https://api.test",
    },
  },
});
