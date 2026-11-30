import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "wxt";

const publicKey =
  "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA3Lux8f2whs8dm6L8QkAtcqWN9vlY549ogZM4waEjZzLTwCzS9Z44abiuHdi8maswH9aL/qXB29/0k6TVq9FAT87L+jtPtUT8RpSZsSqmJey1s64Dc0ni6TNwFyIKOSTFy67f78KvZw4odqRN2NCGVjG+fS3RUnBiAeqMK4CZZF971H6uiB/8wpcGLBq4GO7eaYF/zxfB61Svr640crx/vIVnEMYVrZ+BQsT2BWNecVm9WYJoKcHRVuy1d0aBm7yUwIvFT28Tc5hOQhhIyLELGdh49/Tz/PNiExu6pMhF5Xa0gOu14oh6fZzQFctY6NfDQkOD3jHFetNNgWrdKkpgCQIDAQAB";

export default defineConfig({
  srcDir: "src",
  imports: false,
  modules: ["@wxt-dev/module-react"],
  manifest: () => ({
    name: "Job Coast",
    description:
      "Analyzes the job offer you have open and saves it to your Job Coast contracts.",
    key: publicKey,
    permissions: ["activeTab", "scripting", "storage"],
    host_permissions: [`${import.meta.env.WXT_API_URL}/*`],
    action: { default_title: "Analyze this page with Job Coast" },
    web_accessible_resources: [
      { resources: ["widget.html"], matches: ["<all_urls>"] },
    ],
    externally_connectable: {
      matches: [`${import.meta.env.WXT_APP_URL}/*`],
    },
  }),
  vite: () => ({ plugins: [tailwindcss()] }),
});
