import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";

export default defineConfig({
  base: "/egovbg/children-tax-relief/",
  plugins: [svelte()],
  server: {
    // The Trade Register API sends no CORS headers, so the browser can only reach
    // it through a same-origin path. `vite preview` inherits this proxy as well.
    proxy: {
      "/api/employer-lookup": {
        target: "https://portal.registryagency.bg",
        changeOrigin: true,
        rewrite: (path) => `/CR/api/Deeds/${new URL(path, "http://x").searchParams.get("eik")}`,
      },
    },
  },
});
