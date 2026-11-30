import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "wxt";

export default defineConfig({
  srcDir: "src",
  imports: false,
  modules: ["@wxt-dev/module-react"],
  manifest: {
    name: "Job Coast",
    description:
      "Analyzes the job offer you have open and saves it to your Job Coast contracts.",
    permissions: ["activeTab", "scripting"],
    action: { default_title: "Analyze this page with Job Coast" },
    web_accessible_resources: [
      { resources: ["widget.html"], matches: ["<all_urls>"] },
    ],
  },
  vite: () => ({ plugins: [tailwindcss()] }),
});
