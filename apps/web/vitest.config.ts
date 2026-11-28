import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
    env: {
      VITE_API_URL: "https://api.test",
      VITE_USER_POOL_ID: "eu-north-1_testPool",
      VITE_USER_POOL_CLIENT_ID: "test-client-id",
    },
  },
});
