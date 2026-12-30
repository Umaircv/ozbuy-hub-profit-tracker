import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  build: { rollupOptions: { input: ["index.html", "portfolio.html"] } }, // the dashboard, and the public services page
  server: { proxy: { "/api": "http://127.0.0.1:8787" } },
});
