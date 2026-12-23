import { bindings, defineConfig } from "cf/config";

// Таблица забега дня для Nutcase
export default defineConfig({
  worker: {
    name: "nutcase-board",
    entrypoint: "./src/index.js",
    compatibilityDate: "2026-12-01",
    env: { DB: bindings.d1({ name: "nutcase-board" }) },
  },
});
