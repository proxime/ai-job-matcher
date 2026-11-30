import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    env: {
      PROFILES_TABLE: "profiles-test",
      OFFERS_TABLE: "offers-test",
      USAGE_TABLE: "usage-test",
      DRAFTS_TABLE: "drafts-test",
      ANALYSIS_MODEL_ID: "test-model",
    },
  },
});
