import {
  defineConfig,
} from "vite";

import react
  from "@vitejs/plugin-react";

export default defineConfig(
  {
    plugins: [
      react(),
    ],
    server: {
      host: true,
      port: 5173,
    },
    ...(process.env.VITE_CACHE_DIR
      ? { cacheDir: process.env.VITE_CACHE_DIR }
      : {}),
  }
);